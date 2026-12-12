// Dijalankan sebelum render agar tidak berkedip: mode "auto" mengikuti prefers-color-scheme HP.
const code = `(function(){try{var m=localStorage.getItem('kos-theme')||'auto';var d=m==='dark'||(m==='auto'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
