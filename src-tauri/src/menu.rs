//! The default macOS menu with its own Quit item. The predefined one ends the process without asking
//! the window to close, which skips the frontend's saving of unsaved notes.

use tauri::menu::{Menu, MenuEvent, MenuItem, MenuItemKind};
use tauri::{AppHandle, Manager, Runtime};

const QUIT_ID: &str = "quit";

pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let menu = Menu::default(app)?;
    if let Some(MenuItemKind::Submenu(app_menu)) = menu.items()?.first() {
        // The predefined Quit is the last item of the application submenu.
        let last = app_menu.items()?.len().saturating_sub(1);
        app_menu.remove_at(last)?;
        let label = format!("Quit {}", app.package_info().name);
        app_menu.append(&MenuItem::with_id(app, QUIT_ID, label, true, Some("Cmd+Q"))?)?;
    }
    Ok(menu)
}

/// Quits by closing the main window, so that it saves first.
pub fn handle_event<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
    if event.id() != QUIT_ID {
        return;
    }
    let closing = app.get_webview_window("main").is_some_and(|w| w.close().is_ok());
    if !closing {
        app.exit(0);
    }
}
