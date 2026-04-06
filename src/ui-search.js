import { state } from './state.js';
import { dom } from './dom.js';
import { dict } from './i18n.js';
import { searchSpotify, getAlbumTracks, queueTrack } from './api.js';
import { getDeviceId } from './player.js';
import { renderTrackList } from './ui-player.js';

export function clearBatchSelection() {
    state.selectedTracksToInject.clear();
    if (dom.selectAllCb) dom.selectAllCb.checked = false;
    updateBatchAddUI();
}

export function updateBatchAddUI() {
    const size = state.selectedTracksToInject.size;
    if (size > 0 && dom.batchAddContainer) {
        dom.batchAddContainer.classList.remove('hidden');
        if (dom.batchAddBtn) dom.batchAddBtn.textContent = `${dict[state.currentLang].batchAdd} (${size})`;
    } else {
        if (dom.batchAddContainer) dom.batchAddContainer.classList.add('hidden');
    }

    const allCbs = dom.globalSearchResults?.querySelectorAll('.track-select-cb');
    if (allCbs && allCbs.length > 0) {
        if (dom.selectAllCb) dom.selectAllCb.checked = Array.from(allCbs).every(cb => cb.checked);
    } else {
        if (dom.selectAllCb) dom.selectAllCb.checked = false;
    }
}

export function addLoadMoreButton() {
    const btn = document.createElement('button');
    btn.id = 'load-more-btn';
    btn.className = 'primary-btn';
    btn.style.width = '100%';
    btn.style.marginTop = '15px';
    btn.style.padding = '12px';
    btn.style.background = 'rgba(29, 185, 84, 0.1)';
    btn.style.border = '2px solid var(--accent)';
    btn.style.color = 'var(--accent)';
    btn.style.borderRadius = '12px';
    btn.style.fontWeight = 'bold';
    btn.style.cursor = 'pointer';
    btn.textContent = dict[state.currentLang].loadMore;

    btn.addEventListener('click', loadMoreSearch);
    if (dom.globalSearchResults) dom.globalSearchResults.appendChild(btn);
}

export async function loadMoreSearch() {
    const btn = document.getElementById('load-more-btn');
    if (!btn) return;

    btn.textContent = '...';
    btn.disabled = true;

    try {
        state.currentSearchOffset += 10;
        const data = await searchSpotify(state.lastSearchQuery, state.lastSearchType, state.userCountry, state.currentSearchOffset);

        let newItems = [];
        let hasMore = false;
        if (state.lastSearchType === 'track') {
            newItems = data.tracks?.items || [];
            hasMore = !!data.tracks?.next;
            renderSearchTracks(newItems, true, hasMore);
        } else {
            newItems = data.albums?.items || [];
            hasMore = !!data.albums?.next;
            renderSearchAlbums(newItems, true, hasMore);
        }

        if (state.currentSearchLevel === 0) {
            state.cachedRootData = [...state.cachedRootData, ...newItems];
            state.rootSearchHasMore = hasMore;
            state.rootSearchOffset = state.currentSearchOffset;
        }
    } catch (err) {
        console.error("加载更多失败:", err);
        btn.textContent = "Fail, Retry?";
        btn.disabled = false;
    }
}

export async function executeGlobalSearch() {
    if (!dom.globalSearchInput) return;
    const q = dom.globalSearchInput.value.trim();
    if (!q) return;

    if (dom.globalSearchBtn) dom.globalSearchBtn.textContent = '...';
    try {
        const type = dom.globalSearchType.value;
        state.lastSearchQuery = q;
        state.lastSearchType = type;
        state.currentSearchOffset = 0;
        state.rootSearchQuery = q;
        state.rootSearchType = type;
        state.rootSearchOffset = 0;

        const data = await searchSpotify(q, type, state.userCountry, 0);

        if (dom.globalSearchResults) dom.globalSearchResults.innerHTML = '';
        state.currentSearchLevel = 0;
        if (dom.searchBreadcrumbs) dom.searchBreadcrumbs.classList.add('hidden');
        clearBatchSelection();

        if (!data || data.error) {
            throw new Error(data?.error?.message || "底层连接断路，无数据回流");
        }

        if (type === 'track') {
            state.cachedRootData = data?.tracks?.items || [];
            state.rootSearchHasMore = !!data?.tracks?.next;
            renderSearchTracks(state.cachedRootData, false, state.rootSearchHasMore);
        } else if (type === 'album') {
            state.cachedRootData = data?.albums?.items || [];
            state.rootSearchHasMore = !!data?.albums?.next;
            renderSearchAlbums(state.cachedRootData, false, state.rootSearchHasMore);
        }
    } catch (err) {
        console.error(err);
        if (dom.globalSearchResults) {
            dom.globalSearchResults.innerHTML = `<div style="color: #ff5252; padding: 20px; font-weight: bold; text-align: center;">${dict[state.currentLang].searchError}<br><span style="font-size:12px; font-weight:normal; opacity:0.8;">${err.message || String(err)}</span></div>`;
        }
    } finally {
        if (dom.globalSearchBtn) dom.globalSearchBtn.textContent = dict[state.currentLang].searchBtn;
    }
}

export function renderSearchTracks(tracks, append = false, hasMore = false) {
    if (!dom.globalSearchResults) return;
    if (!append) {
        dom.globalSearchResults.innerHTML = '';
        state.renderedSearchUris.clear();
        state.searchResultMap.clear();
        clearBatchSelection();
    }

    const oldBtn = document.getElementById('load-more-btn');
    if (oldBtn) oldBtn.remove();

    if (!append && tracks.length === 0) {
        dom.globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">${dict[state.currentLang].noTracksFound}</div>`;
        updateBatchAddUI();
        return;
    }

    tracks.forEach(track => {
        state.searchResultMap.set(track.uri, track);
        if (state.renderedSearchUris.has(track.uri)) return;
        state.renderedSearchUris.add(track.uri);

        const div = document.createElement('div');
        div.className = 'track-item';
        div.style.cursor = 'pointer';
        const imgUrl = track.album?.images?.[0]?.url || '';
        const artists = track.artists.map(a => a.name).join(', ');
        const isSelected = state.selectedTracksToInject.has(track.uri);

        div.innerHTML = `
             <input type="checkbox" class="track-select-cb" value="${track.uri}" ${isSelected ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: var(--accent); cursor: pointer;" onclick="event.stopPropagation();">
             <img src="${imgUrl}" style="width:44px; height:44px; border-radius:6px; object-fit:cover; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">
             <div class="track-item-info">
                 <strong>${track.name}</strong>
                 <span>${artists}</span>
             </div>
         `;

        const cb = div.querySelector('.track-select-cb');
        div.addEventListener('click', () => {
            cb.checked = !cb.checked;
            cb.dispatchEvent(new Event('change'));
        });

        cb.addEventListener('change', () => {
            if (cb.checked) {
                state.selectedTracksToInject.set(track.uri, track);
            } else {
                state.selectedTracksToInject.delete(track.uri);
            }
            updateBatchAddUI();
        });

        dom.globalSearchResults.appendChild(div);
    });

    if (hasMore) {
        addLoadMoreButton();
    }
    updateBatchAddUI();
}

export function renderSearchAlbums(albums, append = false, hasMore = false) {
    if (!dom.globalSearchResults) return;
    if (!append) {
        dom.globalSearchResults.innerHTML = '';
        state.renderedSearchUris.clear();
    }

    const oldBtn = document.getElementById('load-more-btn');
    if (oldBtn) oldBtn.remove();
    if (!append && albums.length === 0) return;

    albums.forEach(album => {
        if (state.renderedSearchUris.has(album.uri)) return;
        state.renderedSearchUris.add(album.uri);

        const div = document.createElement('div');
        div.className = 'track-item';
        div.style.cursor = 'pointer';
        const imgUrl = album.images?.[0]?.url || '';

        div.innerHTML = `
             <img src="${imgUrl}" style="width:48px; height:48px; border-radius:8px; object-fit:cover;">
             <div class="track-item-info">
                 <strong>${album.name}</strong>
                 <span>${album.artists.map(a => a.name).join(', ')} • ${album.release_date?.substring(0, 4) || 'N/A'}</span>
             </div>
             <span style="color:var(--text-secondary); opacity:0.6; font-size:18px;">&rarr;</span>
         `;

        div.addEventListener('click', async () => {
            dom.globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--accent);">${dict[state.currentLang].parsingTracks}</div>`;
            if (dom.searchBreadcrumbs) dom.searchBreadcrumbs.classList.remove('hidden');
            state.currentSearchLevel = 1;
            const tracks = await getAlbumTracks(album.id);
            renderSearchTracks(tracks);
        });
        dom.globalSearchResults.appendChild(div);
    });

    if (hasMore) {
        addLoadMoreButton();
    }
}

export async function finalizeBatchAdd(trackArr) {
    const enrichedTracks = trackArr.map(t => ({ ...t, localId: Date.now() + Math.random() }));
    enrichedTracks.forEach(t => state.recentTracks.push(t));
    renderTrackList();

    for (const t of enrichedTracks) {
        try {
            await queueTrack(t.uri, getDeviceId());
        } catch (e) {
            console.error("Queueing failed for track:", t.name, e);
        }
    }

    if (dom.appPanel) dom.appPanel.classList.remove('search-active');
    clearBatchSelection();
    if (dom.globalSearchInput) dom.globalSearchInput.value = '';
    if (dom.globalSearchResults) {
        dom.globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">键入关键词以发掘广袤深邃的 Spotify 宇宙</div>`;
    }
    if (dom.searchBreadcrumbs) dom.searchBreadcrumbs.classList.add('hidden');
    state.currentSearchLevel = 0;
}
