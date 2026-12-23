import Icon from "../icon/Icon";

const SearchBar = ({ value, onChange, resultCount }) => (
  <div className="search">
    <div className="search-field">
      <Icon name="search" size={18} />
      <input
        type="search"
        aria-label="Szukaj pytania lub odpowiedzi"
        placeholder="Szukaj pytania lub odpowiedzi…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && <button type="button" className="icon-btn" onClick={() => onChange("")} aria-label="Wyczyść"><Icon name="close" size={18} /></button>}
    </div>
    {value.trim() && (
      <p className="hint" role="status">
        {resultCount > 0 ? `Pasujące pytania: ${resultCount}` : "Brak wyników. Spróbuj innej frazy."}
      </p>
    )}
  </div>
);

export default SearchBar;
