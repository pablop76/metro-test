// Typ pociągu bywa jedyną różnicą między pytaniami, więc wyróżniamy go w treści
const TRAINS = /(metropolis|inspiro|[śš]kod[aęyąo]?|varsovi[aęio]?)/gi;

const QuestionText = ({ text = "" }) =>
  text.split(TRAINS).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));

export default QuestionText;
