//! KadaiHub デスクトップ版。
//! 画面はデプロイ済みのWeb版(KADAIHUB_URL)をそのまま表示し、
//! ショートカット起動・トレイ常駐・自動起動などOS連携だけをここで担当する。

use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_deep_link::DeepLinkExt as _;
use tauri_plugin_autostart::{MacosLauncher, ManagerExt as _};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_opener::OpenerExt as _;

/// ビルド時に `KADAIHUB_URL=https://... npm run build` で指定する。未指定なら開発用。
const APP_URL: &str = match option_env!("KADAIHUB_URL") {
    Some(u) => u,
    None => "http://localhost:3000",
};

/// ビルド番号(CIの実行番号)。Web側が「新しい版があります」を出す判断に使う
const BUILD: &str = match option_env!("KADAIHUB_BUILD") {
    Some(b) => b,
    None => "0",
};

/// ブラウザでのログイン完了後に届く `kadaihub://auth?access_token=..&refresh_token=..` を処理し、
/// アプリ内のログイン完了ページへ渡す。想定外の形式・文字は無視する。
fn handle_deep_link(app: &AppHandle, raw: &str) {
    let Ok(u) = tauri::Url::parse(raw) else { return };
    if u.scheme() != "kadaihub" || u.host_str() != Some("auth") {
        return;
    }
    let Some(q) = u.query() else { return };
    // トークンはURL安全な文字だけ。それ以外が混ざっていたら捨てる
    if q.is_empty() || !q.chars().all(|c| c.is_ascii_alphanumeric() || "._~%=&-".contains(c)) {
        return;
    }
    let target = format!("{}/auth/desktop-finish#{}", APP_URL.trim_end_matches('/'), q);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.eval(format!("window.location.replace({:?})", target));
    }
    show_window(app);
}

/// Web側(自分のサイトだけ。capabilities/remote.json)から呼ばれる通知。Windowsのトースト通知を出し、
/// ウィンドウが前面でなければタスクバーを点滅させる(Teamsのような気づきやすさ)
#[tauri::command]
fn notify(app: AppHandle, title: String, body: String) {
    use tauri_plugin_notification::NotificationExt as _;
    let cut = |s: String, n: usize| s.chars().take(n).collect::<String>();
    let _ = app.notification().builder().title(cut(title, 80)).body(cut(body, 200)).show();
    if let Some(w) = app.get_webview_window("main") {
        if !w.is_focused().unwrap_or(false) {
            let _ = w.request_user_attention(Some(tauri::UserAttentionType::Informational));
        }
    }
}

fn show_window(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// ショートカット: 前面にあれば隠し、そうでなければ表示して前面へ
fn toggle_window(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) {
            let _ = w.hide();
        } else {
            show_window(app);
        }
    }
}

pub fn run() {
    // 既定のグローバルショートカット(Ctrl+Alt+K)。将来は設定画面で変更可能にする。
    let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyK);

    tauri::Builder::default()
        // 2つ目の起動は、既存のウィンドウを前面に出すだけ
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_window(app)))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![notify])
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, sc, event| {
                    if sc == &shortcut && event.state() == ShortcutState::Pressed {
                        toggle_window(app);
                    }
                })
                .build(),
        )
        .setup(move |app| {
            let url: tauri::Url = APP_URL.parse()?;
            let host = url.host_str().map(str::to_owned);
            let handle = app.handle().clone();

            let hidden = std::env::args().any(|a| a == "--hidden");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("KadaiHub")
                .inner_size(1100.0, 760.0)
                .visible(!hidden)
                // Web側が「デスクトップ版か」を判定できるようにする(GoogleログインはWeb版のみ)
                .initialization_script(format!("window.__KADAIHUB_DESKTOP__ = true; window.__KADAIHUB_BUILD__ = {};", BUILD))
                // 他サイトへの遷移はアプリ内で開かず、既定のブラウザで開く(例: 課題ファイルの署名付きURL)
                .on_navigation(move |u| {
                    let same = u.host_str().map(str::to_owned) == host;
                    // Googleログインは、埋め込み画面では拒否されるので、システムのブラウザで行う
                    let browser_login = same && u.path().starts_with("/auth/desktop-start");
                    if (!same || browser_login) && matches!(u.scheme(), "http" | "https") {
                        let _ = handle.opener().open_url(u.as_str(), None::<&str>);
                    }
                    same && !browser_login
                })
                .build()?;

            // ブラウザでのログイン後に kadaihub:// で戻ってくる(起動中・起動時の両方)
            let dl_handle = app.handle().clone();
            app.deep_link().on_open_url(move |ev| {
                for u in ev.urls() {
                    handle_deep_link(&dl_handle, u.as_str());
                }
            });
            if let Ok(Some(urls)) = app.deep_link().get_current() {
                for u in urls {
                    handle_deep_link(app.handle(), u.as_str());
                }
            }

            // 初回起動時は自動起動をONにする(トレイのメニューでいつでもOFFにできる)
            let auto = app.autolaunch();
            if !auto.is_enabled().unwrap_or(false) && app.path().app_data_dir().map(|d| !d.join(".autostart-asked").exists()).unwrap_or(false) {
                let _ = auto.enable();
                if let Ok(d) = app.path().app_data_dir() {
                    let _ = std::fs::create_dir_all(&d);
                    let _ = std::fs::write(d.join(".autostart-asked"), b"1");
                }
            }

            // ショートカット登録(他のソフトと衝突した場合も、アプリ自体は起動する)
            if let Err(e) = app.global_shortcut().register(shortcut) {
                eprintln!("ショートカット Ctrl+Alt+K を登録できませんでした: {e}");
            }

            // トレイ
            let show = MenuItem::with_id(app, "show", "KadaiHubを開く (Ctrl+Alt+K)", true, None::<&str>)?;
            let autostart = CheckMenuItem::with_id(app, "autostart", "PC起動時に自動起動", true, auto.is_enabled().unwrap_or(false), None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "終了", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &autostart, &PredefinedMenuItem::separator(app)?, &quit])?;

            let autostart_item = autostart.clone();
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("KadaiHub")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, ev| match ev.id().as_ref() {
                    "show" => show_window(app),
                    "autostart" => {
                        let a = app.autolaunch();
                        let _ = if a.is_enabled().unwrap_or(false) { a.disable() } else { a.enable() };
                        let _ = autostart_item.set_checked(a.is_enabled().unwrap_or(false));
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, ev| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                        show_window(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        // ×ボタンでは終了せず、トレイに隠れて常駐する
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("KadaiHubの起動に失敗しました");
}
