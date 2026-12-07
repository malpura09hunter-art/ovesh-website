const $ = id => document.getElementById(id);
let latest = null;

function bytes(value) {
  const n = Number(value || 0);
  if (n < 1_000_000_000) return (n / 1_000_000).toFixed(n ? 1 : 0) + ' MB';
  return (n / 1_000_000_000).toFixed(2) + ' GB';
}
function render(state) {
  latest = state;
  const used = Number(state.storage?.usedBytes || 0);
  const quota = Number(state.storage?.quotaBytes || 10_000_000_000);
  const remaining = Math.max(0, quota - used);
  const percent = quota ? Math.min(100, used / quota * 100) : 0;
  $('statusText').textContent = state.syncStatus || 'Ready';
  $('statusDot').style.background = /attention|required|full|not connected/i.test(state.syncStatus || '') ? '#e4a65b' : '#35c78b';
  $('folderCount').textContent = (state.folders || []).length + ' selected';
  $('storageUsed').textContent = bytes(used);
  $('storageCaption').textContent = 'of 10 GB allowed in this OV CLOUD storage bucket';
  $('storageMeter').style.width = percent + '%';
  $('storagePercent').textContent = percent.toFixed(1) + '% used';
  $('storageRemaining').textContent = bytes(remaining) + ' available';
  $('queueCount').textContent = (state.queuedCount || 0) + ' queued';
  $('currentActivity').textContent = state.currentFile ? 'Uploading ' + state.currentFile : (state.syncStatus || 'Waiting for folders.');
  $('lastSync').textContent = state.lastSyncedAt ? 'Last uploaded: ' + new Date(state.lastSyncedAt).toLocaleString() : 'No completed backup yet.';
  $('lastError').textContent = state.lastError || '';
  $('pause').textContent = state.paused ? 'Resume backup' : 'Pause backup';

  const list = $('folderList');
  list.replaceChildren();
  if (!state.folders?.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = 'No folders selected yet.<br>Choose any folder on C:, D:, E: or an external drive.';
    list.append(empty);
    return;
  }
  for (const folder of state.folders) {
    const row = document.createElement('div');
    row.className = 'folder';
    const icon = document.createElement('div');
    icon.className = 'folder-icon';
    icon.textContent = '▰';
    const meta = document.createElement('div');
    meta.className = 'folder-meta';
    const name = document.createElement('div');
    name.className = 'folder-name';
    name.textContent = folder.name;
    const location = document.createElement('div');
    location.className = 'folder-path';
    location.textContent = folder.path;
    location.title = folder.path;
    const availability = document.createElement('div');
    availability.className = 'folder-status' + (folder.available === false ? ' offline' : '');
    availability.textContent = folder.available === false ? 'Drive unavailable · reconnect to resume' : 'Automatic backup enabled';
    meta.append(name, location, availability);
    const remove = document.createElement('button');
    remove.className = 'danger';
    remove.textContent = 'Remove';
    remove.addEventListener('click', async () => {
      if (confirm('Stop backing up this folder? Existing cloud copies will remain untouched.')) {
        render(await window.ovCloud.removeFolder(folder.id));
      }
    });
    row.append(icon, meta, remove);
    list.append(row);
  }
}
$('addFolder').addEventListener('click', async () => render(await window.ovCloud.chooseFolder()));
$('signIn').addEventListener('click', async () => { await window.ovCloud.signIn(); render(await window.ovCloud.getState()); });
$('syncNow').addEventListener('click', async () => render(await window.ovCloud.syncNow()));
$('pause').addEventListener('click', async () => render(await window.ovCloud.setPaused(!latest?.paused)));
$('openCloud').addEventListener('click', () => window.ovCloud.openCloud());
window.ovCloud.onState(render);
window.ovCloud.getState().then(render).catch(error => $('lastError').textContent = error.message);