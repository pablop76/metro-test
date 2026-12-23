import Icon from "../icon/Icon";

const StarButton = ({ active, onClick }) => (
  <button
    type="button"
    className={`icon-btn star-btn ${active ? "is-active" : ""}`}
    onClick={onClick}
    aria-pressed={active}
    aria-label="Oznacz jako trudne"
    title={active ? "Usuń z trudnych" : "Oznacz jako trudne"}
  >
    <Icon name="star" filled={active} />
  </button>
);

export default StarButton;
