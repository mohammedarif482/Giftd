"use client";
import { sorts } from "./filters";
import { useShop } from "./shop";
import { Icon } from "./ui";

export function PreferencesView() {
  const { prefs, setPrefs, ready } = useShop();
  if (!ready) return <main className="wrap page" aria-busy="true" />;
  return (
    <main className="wrap page narrow">
      <h1 className="big">Preferences</h1>
      <p className="lead">Changes save as you make them, in this browser.</p>
      <div className="panel prefs">
        <label className="pref">
          <span><b>Sort pieces by</b><small>The order you see first on the home page.</small></span>
          <span className="sort pick">
            <select value={prefs.sort} onChange={(e) => setPrefs({ sort: e.target.value })}>{sorts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <Icon name="down" />
          </span>
        </label>
        <label className="pref">
          <span><b>Play highlights automatically</b><small>Move to the next slide without a tap.</small></span>
          <input type="checkbox" role="switch" className="switch" checked={prefs.autoplay} onChange={(e) => setPrefs({ autoplay: e.target.checked })} />
        </label>
        <label className="pref">
          <span><b>Fill in my details at checkout</b><small>Uses the name, number and address from Account.</small></span>
          <input type="checkbox" role="switch" className="switch" checked={prefs.fill} onChange={(e) => setPrefs({ fill: e.target.checked })} />
        </label>
      </div>
    </main>
  );
}
