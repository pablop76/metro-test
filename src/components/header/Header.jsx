import Icon from "../icon/Icon";

const Header = ({ onSettings, onHelp }) => (
  <header className="app-header">
    <svg className="app-logo" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12.9 51.1a27 27 0 1138.2 0" fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 13h20a6 6 0 016 6v23a6 6 0 01-6 6H22a6 6 0 01-6-6V19a6 6 0 016-6z" fill="var(--logo-body)" />
      <path d="M21 19h22v13H21z" fill="var(--logo-window)" />
      <circle cx="23.5" cy="40" r="2.6" fill="var(--logo-window)" />
      <circle cx="40.5" cy="40" r="2.6" fill="var(--logo-window)" />
      <path d="M24 50l-5 8M40 50l5 8" stroke="var(--logo-body)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
    <div className="app-title">
      <h1>Test okresowy dla maszynistów <span>metra</span></h1>
      <p>Symulator pytań • Metro Warszawskie</p>
    </div>
    <div className="app-header-actions">
      <button type="button" className="header-btn" onClick={onSettings} aria-label="Ustawienia"><Icon name="settings" size={20} /><span>Ustawienia</span></button>
      <button type="button" className="header-btn" onClick={onHelp} aria-label="Pomoc"><Icon name="help" size={20} /><span>Pomoc</span></button>
    </div>
  </header>
);

export default Header;
