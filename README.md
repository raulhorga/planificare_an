# Weekend Journal, „Albumul” (v5)

O singură pagină: tot anul în 12 carduri de calendar, iar dedesubt lista de dorințe.

## Instalare
Pune **toate** fișierele în același director pe hosting, peste cele vechi. Test local: `python3 -m http.server 8000`.
Înlocuiește versiunile vechi pe toate dispozitivele: cea originală nu cunoaște dorințele și le omite din EtherCalc când salvează.

## Folosire
- Se deschide pe ziua curentă. `‹` `›` schimbă anul (1900–2200), **Azi** te aduce înapoi.
- Fiecare lună e un card de calendar, cu numărul săptămânii în stânga (S52). Weekendurile cu planuri sunt albe, zilele lucrătoare cu ceva trecut sunt albastre, azi are cifra în galben. Apasă pe o zi ca să adaugi sau să modifici; ce ai scris se salvează și când schimbi ziua sau închizi.
- Dorințe: bifează ce ați văzut, `+` adaugă, creionul modifică sau șterge.

## Date
Datele de pe foile din 2026 sunt în `data.js`. Se adaugă o singură dată și nu se dublează; modificările tale au prioritate.
EtherCalc: https://calc.domainepublic.net/glo9m1jolj7l
Antet: `record_type,id,date,title,place,type,status,notes,updated_at,deleted`, cu `record_type` = `event`, `wish` sau `day`.
Dacă foaia are alt antet, aplicația nu o suprascrie. Evită editarea simultană pe două dispozitive și descarcă din când în când un CSV.

Fontul Jost este sub licența SIL Open Font License.
