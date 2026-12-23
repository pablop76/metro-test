// Wybór jednej z kilku opcji (przyciski radio ze wspólną ramką)
const Segmented = ({ label, name, options, value, onChange }) => (
  <fieldset className="segmented">
    <legend className="sr-only">{label}</legend>
    {Object.entries(options).map(([key, text]) => (
      <label key={key} className={value === key ? "is-active" : ""}>
        <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} />
        {text}
      </label>
    ))}
  </fieldset>
);

export default Segmented;
