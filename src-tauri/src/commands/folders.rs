use std::path::{Path, PathBuf};

use tauri::{command, AppHandle, Manager, State};

use crate::folders::{self, FolderStats};
use crate::registry::{self, registry_path};
use crate::{indexer, AppState};

#[command]
pub async fn list_folders(vault_path: String) -> Result<Vec<String>, String> {
    folders::list(Path::new(&vault_path)).map_err(|e| e.to_string())
}

#[command]
pub async fn create_folder(vault_path: String, folder: String) -> Result<(), String> {
    folders::create(Path::new(&vault_path), &folder).map_err(to_message)
}

#[command]
pub async fn move_folder(
    vault_path: String,
    from: String,
    to: String,
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let vaults = registered_vaults(&app_handle)?;
    folders::relocate(Path::new(&vault_path), &from, &to, &vaults).map_err(to_message)?;
    reconcile_open_vault(&state).await;
    Ok(())
}

#[command]
pub async fn delete_folder(
    vault_path: String,
    folder: String,
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let vaults = registered_vaults(&app_handle)?;
    folders::delete(Path::new(&vault_path), &folder, &vaults).map_err(to_message)?;
    reconcile_open_vault(&state).await;
    Ok(())
}

#[command]
pub async fn inspect_folder(vault_path: String, folder: String) -> Result<FolderStats, String> {
    folders::inspect(Path::new(&vault_path), &folder).map_err(to_message)
}

#[command]
pub async fn move_note(
    vault_path: String,
    path: String,
    folder: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let target = folders::move_note(Path::new(&vault_path), Path::new(&path), &folder)
        .map_err(to_message)?;
    reconcile_open_vault(&state).await;
    Ok(target.to_string_lossy().to_string())
}

/// The full error chain, so the cause is not lost.
pub fn to_message(error: anyhow::Error) -> String {
    format!("{error:#}")
}

pub fn registered_vaults(app_handle: &AppHandle) -> Result<Vec<PathBuf>, String> {
    let app_data = app_handle.path().app_data_dir().map_err(|e| e.to_string())?;
    let registry = registry::load(&registry_path(app_data)).map_err(to_message)?;
    Ok(registry.vaults.into_iter().map(|v| PathBuf::from(v.path)).collect())
}

/// Brings the open vault's index up to date after files moved.
pub async fn reconcile_open_vault(state: &State<'_, AppState>) {
    let open = state
        .vault
        .lock()
        .unwrap()
        .as_ref()
        .map(|ctx| (ctx.db.clone(), ctx.vault_root.clone()));
    if let Some((pool, root)) = open {
        if let Err(e) = indexer::reconcile(&pool, &root).await {
            log::warn!("Vault index incomplete for {}: {e:#}", root.display());
        }
    }
}
