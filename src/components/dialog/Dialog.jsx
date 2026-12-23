import { useLayoutEffect, useRef } from "react";
import Icon from "../icon/Icon";

// Natywny <dialog>: przeglądarka sama pilnuje fokusu, klawisza Esc i tła
const Dialog = ({ title, onClose, wide = false, children }) => {
  const ref = useRef(null);

  // useLayoutEffect: close() musi zadziałać, zanim okno zniknie ze strony, inaczej fokus nie wróci na przycisk
  useLayoutEffect(() => {
    const dialog = ref.current;
    // jsdom nie ma showModal()
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => dialog.close?.();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "dialog--wide" : ""}`}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog-body">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Zamknij"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

export default Dialog;
