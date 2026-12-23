import Dialog from "../dialog/Dialog";
import Icon from "../icon/Icon";
import Segmented from "./Segmented";

const THEMES = { dark: "Ciemny", light: "Jasny" };
const STYLES = { default: "Domyślny", industrial: "Industrial", retro: "Retro" };

const Settings = ({ theme, onTheme, visualStyle, onVisualStyle, audio, onAudio, onRefresh, onClose }) => (
  <Dialog title="Ustawienia" onClose={onClose}>
    <div className="setting">
      <p className="setting-name">Motyw</p>
      <Segmented label="Motyw" name="theme" options={THEMES} value={theme} onChange={onTheme} />
    </div>
    <div className="setting">
      <p className="setting-name">Styl</p>
      <Segmented label="Styl" name="visualStyle" options={STYLES} value={visualStyle} onChange={onVisualStyle} />
    </div>
    <label className="setting setting--row">
      <span>
        <span className="setting-name">Dźwięk po odpowiedzi</span>
        <span className="hint">Oklaski albo śmiech. W egzaminie wyłączony.</span>
      </span>
      <input type="checkbox" className="switch" role="switch" checked={audio} onChange={(e) => onAudio(e.target.checked)} />
    </label>
    <div className="setting setting--row">
      <span>
        <span className="setting-name">Najnowsze pytania</span>
        <span className="hint">Wczytuje aplikację od nowa. Przerwany test zostaje.</span>
      </span>
      <button type="button" className="btn" onClick={onRefresh}><Icon name="refresh" size={18} />Odśwież</button>
    </div>
  </Dialog>
);

export default Settings;
