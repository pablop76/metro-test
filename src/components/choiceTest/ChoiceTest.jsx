// Kolejność: kategorie egzaminacyjne, potem „Trudne”, na końcu Seria 81
const order = (key) => (key === "81" ? 2 : key === "starred" ? 1 : 0);

const ChoiceTest = ({ handleTest, test, categories, categoryLimits }) => (
  <fieldset className="category-list">
    <legend className="field-label">Wybór zakresu pytań:</legend>
    {Object.entries(categories)
      .sort(([a], [b]) => order(a) - order(b))
      .map(([key, label]) => {
        const isActive = test.includes(key);
        return (
          <label key={key} className={`category-pill ${isActive ? "is-active" : ""}`}>
            <input type="checkbox" name="choiceTest" value={key} checked={isActive} onChange={handleTest} />
            {label}
            <span className="pill-count">{categoryLimits[key] || 0}</span>
          </label>
        );
      })}
  </fieldset>
);

export default ChoiceTest;
