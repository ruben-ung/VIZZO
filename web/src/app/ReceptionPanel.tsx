import s from "./landing.module.css";

// Date demonstrative (clinică fictivă), etichetate ca atare sub panou.
const TODAY: [string, string, string, string, boolean][] = [
  ["09:00", "Ana Popescu", "Consultație", "Dr. Ionescu", false],
  ["10:00", "Maria Vasile", "Detartraj", "Dr. Marin", true],
  ["10:00", "Mihai Radu", "Plombă compozit", "Dr. Ionescu", false],
  ["11:00", "Elena Dobre", "Radiografie panoramică", "Dr. Pop", true],
  ["12:00", "Radu Stan", "Tratament de canal", "Dr. Pop", false],
  ["13:00", "Ioana Toma", "Albire profesională", "Dr. Marin", true],
];
const CALLS = [["0722 … 418", "întreabă de implant"], ["0744 … 905", "vrea ofertă pentru aparat dentar"]];

export function ReceptionPanel() {
  return (
    <section className={s.green} aria-labelledby="panel-title">
      <div className={`container ${s.greenInner}`}>
        <div className={s.greenCopy}>
          <h2 id="panel-title" className={s.h2} data-reveal>Dimineața, recepția vede tot dintr-o privire.</h2>
          <p className={s.greenLead} data-reveal>Orarul fiecărui medic, programările făcute de asistent peste noapte și pacienții care vor să fie sunați. Programările telefonice se adaugă din același loc, ca asistentul să nu dea niciodată aceeași oră de două ori.</p>
        </div>
        <div className={s.panel} aria-label="Exemplu de panou al recepției">
          <div className={s.panelRail} aria-hidden="true">
            <span className={s.panelLogo}>vizzo</span>
            <span data-active>Azi</span><span>Programări</span><span>De sunat înapoi <b>2</b></span><span>Conversații</span><span>Rapoarte</span>
          </div>
          <div className={s.panelMain}>
            <div className={s.panelHead}>
              <strong>Azi</strong>
              <span><span className="num">6</span> programări · <span className="num">3</span> făcute de asistent</span>
            </div>
            <ul className={s.panelList}>
              {TODAY.map(([t, name, svc, doc, ai]) => (
                <li key={t + name} data-seq>
                  <span className="num">{t}</span>
                  <span><strong>{name}</strong><em>{svc}</em></span>
                  <span className={s.panelDoc}>{doc}</span>
                  {ai ? <span className={s.panelAi}>Asistent</span> : <span className={s.panelRec}>Recepție</span>}
                </li>
              ))}
            </ul>
            <div className={s.panelCalls} data-seq>
              <strong>De sunat înapoi</strong>
              {CALLS.map(([ph, why]) => <p key={ph}><span className="num">{ph}</span> · {why}</p>)}
            </div>
          </div>
        </div>
        <p className={s.greenCaption}>Exemplu cu date fictive. Așa arată panoul recepției în Vizzo.</p>
      </div>
    </section>
  );
}
