import Icon from "../icon/Icon";

const ITEMS = [
  { view: "start", label: "Start", icon: "play" },
  { view: "powtorki", label: "Powtórki", icon: "repeat" },
  { view: "statystyki", label: "Statystyki", icon: "chart" },
  { view: "historia", label: "Historia", icon: "history" },
  { view: "mapa", label: "Mapa", icon: "map" },
];

// Na telefonie pasek przyklejony na dole, od 768 px rząd przycisków pod nagłówkiem (App.css)
const MainNav = ({ view, onNavigate }) => (
  <nav className="main-nav" aria-label="Główna nawigacja">
    {ITEMS.map((item) => (
      <a
        key={item.view}
        href={`#${item.view}`}
        className={view === item.view ? "is-active" : ""}
        aria-current={view === item.view ? "page" : undefined}
        onClick={(e) => { e.preventDefault(); onNavigate(item.view); }}
      >
        <Icon name={item.icon} filled={item.icon === "play"} />
        {item.label}
      </a>
    ))}
  </nav>
);

export default MainNav;
