import SettingsManager from './settings.js';
import ThemeManager from './theme.js';
import CloakManager from './cloak.js';
import HotkeyManager from './hotkeys.js';
import UIManager from './ui.js';
import { supabase } from './supabase-client.js';
import { startLiveViewers } from './live-viewers.js';

class SpydrCoreRegistry {
    constructor() { this.modules = {}; }
    register(name, instance) { this.modules[name] = instance; }
    get(name) { return this.modules[name]; }
    async boot() {
        const settings = new SettingsManager();
        this.register('settings', settings);
        const theme = new ThemeManager(this);
        this.register('theme', theme);
        const cloak = new CloakManager(this);
        this.register('cloak', cloak);
        const hotkeys = new HotkeyManager(this);
        this.register('hotkeys', hotkeys);
        const ui = new UIManager(this);
        this.register('ui', ui);
        settings.init();
        await theme.init();
        cloak.init();
        hotkeys.init();
        ui.init();
        console.log("spydr engine // Core Stack Booted & Themes Injected.");
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (document.body?.dataset?.memberApp) {
        let layer = document.getElementById('bg-effects-container');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'bg-effects-container';
            document.body.prepend(layer);
        }
        Object.assign(layer.style, {position:'fixed',inset:'0',zIndex:'-1',pointerEvents:'none',overflow:'hidden'});
        for (const [id,tag] of [['stars-canvas','canvas'],['fog-overlay','div'],['theme-fx-container','div']]) {
            if (!document.getElementById(id)) {
                const node = document.createElement(tag);
                node.id = id;
                Object.assign(node.style, {position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
                layer.appendChild(node);
            }
        }
    }
    const warning = document.getElementById('js-warning');
    window.SpydrKernel = new SpydrCoreRegistry();
    try {
        await window.SpydrKernel.boot();
        const applyAccountPreferences = user => {
            const preferences = user?.user_metadata?.preferences;
            if (!preferences) return;
            const settings = window.SpydrKernel?.get?.('settings');
            const theme = window.SpydrKernel?.get?.('theme');
            const allowedThemes = new Set(['spydr','christmas','halloween','fourth-of-july','valentines','easter','sunny-day','neegy','flowstate','ducky','coffee-shop','custom']);
            const allowedBackgrounds = new Set(['none','stars','fog','gradient','theme']);
            const allowedVideos = new Set(['none','v1-b','v2-b','v3-b','v4-b','v5-b','v6-b']);
            if (allowedThemes.has(preferences.theme)) settings?.set('theme', preferences.theme, {notify:false});
            if (allowedBackgrounds.has(preferences.bgStyle)) settings?.set('bgStyle', preferences.bgStyle, {notify:false});
            if (allowedVideos.has(preferences.videoBackground)) settings?.set('videoBackground', preferences.videoBackground, {notify:false});
            if (typeof preferences.starsEnabled === 'boolean') settings?.set('starsEnabled', preferences.starsEnabled, {notify:false});
            if (/^#[0-9a-f]{6}$/i.test(String(preferences.accent || ''))) settings?.set('accent', preferences.accent, {notify:false});
            if (preferences.customTheme && typeof preferences.customTheme === 'object') settings?.set('customTheme', preferences.customTheme, {notify:false});
            settings?.save?.();
            theme?.applyAccent(settings?.get('accent') || 'purple');
            theme?.applyTheme(settings?.get('theme') || 'spydr').catch(error => console.warn('spydr // account theme update failed:', error));
            theme?.applyVideoBackground(settings?.get('videoBackground') || 'none');
        };
        // Only the separate Members app copies require a signed-in member session.
        // Regular Spydr apps stay public even if a page accidentally carries this data attribute.
        const memberAppRoute = Boolean(document.body?.dataset?.memberApp) && window.location.pathname.startsWith('/members/apps/');
        supabase.auth.getSession().then(({data,error}) => {
            if (error) throw error;
            // Friendly tool routes use the public Spydr apps by default.
            // Signed-in members get the matching workspace copy instead.
            const memberToolRoutes = {
                '/console': '/members/apps/tools/crosh.html',
                '/math': '/members/apps/tools/calc.html',
                '/notebook': '/members/apps/tools/notes.html',
                '/workspace': '/members/apps/tools/edit.html',
                '/library': '/members/apps/tools/movie.html',
                '/watch': '/members/apps/tools/yt-player.html',
                '/simulation': '/members/apps/tools/play-ps5.emu.html'
            };
            const memberDestination = memberToolRoutes[window.location.pathname];
            if (data.session?.user && memberDestination) {
                window.location.replace(memberDestination + window.location.search + window.location.hash);
                return;
            }
            if (memberAppRoute && !data.session?.user) {
                const returnTo = window.location.pathname + window.location.search + window.location.hash;
                window.location.replace('/members/?returnTo=' + encodeURIComponent(returnTo));
                return;
            }
            applyAccountPreferences(data.session?.user);
        }).catch(error => console.warn('spydr // account preferences unavailable:', error));
        supabase.auth.onAuthStateChange((event,session) => {
            if (session?.user) window.setTimeout(() => applyAccountPreferences(session.user), 0);
            else if (memberAppRoute) window.location.replace('/members/');
        });
        window.addEventListener('storage', event => {
            if (event.key !== 'spydr_config_matrix') return;
            const settings = window.SpydrKernel?.get?.('settings');
            const theme = window.SpydrKernel?.get?.('theme');
            settings?.init?.();
            theme?.applyAccent(settings?.get?.('accent') || 'purple');
            theme?.applyTheme(settings?.get?.('theme') || 'spydr').catch(error => console.warn('spydr // shared settings update failed:', error));
            theme?.applyVideoBackground(settings?.get?.('videoBackground') || 'none');
        });
        window.dispatchEvent(new CustomEvent('spydr:kernel-ready'));
        warning?.remove();
    } catch (error) {
        console.error('spydr engine // failed to boot:', error);
        if (warning) warning.innerHTML = '<strong>SYS_ERROR:</strong> Spydr failed to start. Check the browser console.';
    }
    startLiveViewers();
    const loader = document.getElementById('loader') || document.getElementById('loading-screen');
    if (loader) {
        setTimeout(() => {
            loader.style.opacity = '0';
            loader.style.pointerEvents = 'none';
            setTimeout(() => loader.remove(), 500);
        }, 300);
    }
});