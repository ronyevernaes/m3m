use std::path::Path;

use tauri::command;

use crate::folders;

#[command]
pub async fn list_folders(vault_path: String) -> Result<Vec<String>, String> {
    folders::list(Path::new(&vault_path)).map_err(|e| e.to_string())
}
