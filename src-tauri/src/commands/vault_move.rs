use std::path::{Path, PathBuf};

use tauri::{command, AppHandle, Manager, State};

use super::folders::{reconcile_open_vault, registered_vaults, to_message};
use crate::registry::{self, registry_path};
use crate::vault_move::{self, Destination, Item, MovePlan};
use crate::AppState;

/// Only registered vaults can be destinations.
fn vault_root(app_handle: &AppHandle, vault_id: &str) -> Result<PathBuf, String> {
    let app_data = app_handle.path().app_data_dir().map_err(|e| e.to_string())?;
    let registry = registry::load(&registry_path(app_data)).map_err(to_message)?;
    registry
        .vaults
        .into_iter()
        .find(|v| v.id == vault_id)
        .map(|v| PathBuf::from(v.path))
        .ok_or_else(|| format!("Vault not found: {vault_id}"))
}

#[command]
pub async fn check_vault_move(
    vault_path: String,
    item: Item,
    target_vault_id: String,
    target_folder: String,
    app_handle: AppHandle,
) -> Result<MovePlan, String> {
    let root = vault_root(&app_handle, &target_vault_id)?;
    let destination = Destination { root: &root, folder: &target_folder };
    let vaults = registered_vaults(&app_handle)?;
    vault_move::check(Path::new(&vault_path), &item, &destination, &vaults).map_err(to_message)
}

#[command]
pub async fn move_to_vault(
    vault_path: String,
    item: Item,
    target_vault_id: String,
    target_folder: String,
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let root = vault_root(&app_handle, &target_vault_id)?;
    let destination = Destination { root: &root, folder: &target_folder };
    let vaults = registered_vaults(&app_handle)?;
    let result = vault_move::run(Path::new(&vault_path), &item, &destination, &vaults);
    // A failed move may still have removed part of the source.
    reconcile_open_vault(&state).await;
    result.map(|_| ()).map_err(to_message)
}
