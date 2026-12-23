import Icon from "../icon/Icon";

const Footer = () => (
  <footer className="app-footer">
    <p>Test może zawierać błędne odpowiedzi.</p>
    <p>© pablop76 2021–{new Date().getFullYear()}</p>
    <div className="footer-links">
      <a className="btn btn--pill" href="mailto:pawelpoltoraczyk@gmail.com"><Icon name="mail" size={18} />Kontakt</a>
      <a className="btn btn--pill" href="https://web-service.com.pl/" target="_blank" rel="noreferrer"><Icon name="globe" size={18} />web-service</a>
    </div>
  </footer>
);

export default Footer;
