import { Legal } from "@/components/Legal";

export const metadata = { title: "Termeni și condiții" };

// Model de pornire. TREBUIE verificat de un avocat înainte de primul client (date firmă, răspundere, jurisdicție).
export default function Terms() {
  return (
    <Legal title="Termeni și condiții" updated="13 decembrie 2026">
      <p className="notice notice-warn">Document model, în curs de revizuire juridică.</p>
      <h2>1. Serviciul</h2>
      <p>Vizzo oferă clinicilor un asistent virtual care răspunde pacienților pe baza informațiilor furnizate de clinică și înregistrează programări în calendarul clinicii, plus un panou de administrare.</p>
      <h2>2. Responsabilitatea pentru informații</h2>
      <p>Clinica răspunde de corectitudinea programului, prețurilor și celorlalte date introduse. Asistentul nu oferă sfaturi medicale și nu înlocuiește consultul de specialitate.</p>
      <h2>3. Abonament și plată</h2>
      <p>Serviciul se plătește lunar, conform ofertei sau contractului semnat. Abonamentul se poate anula cu un preaviz de 30 de zile.</p>
      <h2>4. Date personale</h2>
      <p>Pentru datele pacienților, clinica este operator, iar Vizzo este persoană împuternicită. Detalii în <a href="/confidentialitate">Politica de confidențialitate</a>.</p>
      <h2>5. Contact</h2>
      <p>contact@vizzo.ro</p>
    </Legal>
  );
}
