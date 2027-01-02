mod app_settings;
pub mod commands;
pub mod folders;
pub mod frontmatter;
pub mod indexer;
#[cfg(target_os = "macos")]
mod menu;
pub mod models;
pub mod registry;
pub mod vault_move;
pub mod wikilinks;
mod vault_settings;
#[cfg(test)]
mod tests;

use std::path::PathBuf;
use std::sync::Mutex;

use notify::RecommendedWatcher;
use sqlx::SqlitePool;

pub struct VaultContext {
    pub vault_root: PathBuf,
    pub db: SqlitePool,
    /// Dropping this stops the notify watcher (RAII). None when watching failed (e.g. TCC denied).
    pub _watcher: Option<RecommendedWatcher>,
}

pub struct AppState {
    pub vault: Mutex<Option<VaultContext>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.menu(menu::build).on_menu_event(menu::handle_event);

    builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState { vault: Mutex::new(None) })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::folders::list_folders,
            commands::folders::create_folder,
            commands::folders::move_folder,
            commands::folders::delete_folder,
            commands::folders::inspect_folder,
            commands::folders::move_note,
            commands::vault_move::check_vault_move,
            commands::vault_move::move_to_vault,
            commands::notes::list_notes,
            commands::notes::read_note,
            commands::notes::write_note,
            commands::notes::create_note,
            commands::notes::rename_note,
            commands::notes::rename_wikilinks,
            commands::notes::delete_note,
            commands::vault::open_vault,
            commands::vault::list_vaults,
            commands::vault::create_vault,
            commands::vault::register_vault,
            commands::vault::rename_vault,
            commands::vault::remove_vault,
            commands::vault::close_vault,
            commands::vault::reveal_vault,
            commands::vault::pick_folder,
            commands::search::search_notes,
            commands::graph::get_backlinks,
            commands::settings::get_settings,
            commands::settings::save_settings,
            commands::vault::update_vault_color,
            commands::vault_settings::get_vault_settings,
            commands::vault_settings::save_vault_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
