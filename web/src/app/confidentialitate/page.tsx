import { Legal } from "@/components/Legal";

export const metadata = { title: "Confidențialitate și GDPR" };

// Model de pornire. TREBUIE completat cu datele firmei și verificat de un avocat / DPO.
export default function Privacy() {
  return (
    <Legal title="Confidențialitate și GDPR" updated="13 decembrie 2026">
      <p className="notice notice-warn">Document model, în curs de revizuire juridică.</p>
      <h2>Ce date prelucrăm</h2>
      <ul>
        <li>Pentru pacienți: mesajele trimise în chat, numele și numărul de telefon dat pentru programare.</li>
        <li>Pentru clinici: datele de cont ale echipei (email) și informațiile despre clinică.</li>
      </ul>
      <h2>De ce</h2>
      <p>Ca să răspundem la întrebări, să înregistrăm programarea cerută și să o arătăm recepției clinicii. Nu folosim datele pentru publicitate și nu le vindem.</p>
      <h2>Cine are acces</h2>
      <p>Clinica la care v-ați programat (operatorul datelor) și Vizzo, ca împuternicit, doar pentru funcționarea serviciului. Mesajele sunt procesate de un furnizor de inteligență artificială și stocate pe servere din Uniunea Europeană.</p>
      <h2>Cât timp</h2>
      <p>Conversațiile sunt păstrate cel mult 12 luni, iar programările atât cât le cere clinica pentru evidența ei.</p>
      <h2>Drepturile dumneavoastră</h2>
      <p>Puteți cere acces, corectare sau ștergere scriind clinicii sau la contact@vizzo.ro. Aveți dreptul să depuneți plângere la ANSPDCP.</p>
    </Legal>
  );
}
