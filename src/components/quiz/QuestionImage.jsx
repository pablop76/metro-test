import { useState } from "react";
import Dialog from "../dialog/Dialog";
import { assetUrl } from "../../utils/assetUrl";

const QuestionImage = ({ src }) => {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  if (failed) return <p className="hint">[Brak grafiki]</p>;
  const url = assetUrl(src);
  return (
    <>
      <button type="button" className="question-image" onClick={() => setZoomed(true)} aria-label="Powiększ ilustrację">
        <img src={url} alt="" onError={() => setFailed(true)} />
      </button>
      {zoomed && (
        <Dialog title="Ilustracja" wide onClose={() => setZoomed(false)}>
          <img className="dialog-image" src={url} alt="" />
        </Dialog>
      )}
    </>
  );
};

export default QuestionImage;
