# Weekend Journal, „Albumul” (v5)

O singură pagină: tot anul într-un tabel pe luni și săptămâni, iar dedesubt lista de dorințe.

## Instalare
Pune **toate** fișierele în același director pe hosting, peste cele vechi. Test local: `python3 -m http.server 8000`.
Înlocuiește versiunile vechi pe toate dispozitivele: cea originală nu cunoaște dorințele și le omite din EtherCalc când salvează.

## Folosire
- Se deschide pe anul și săptămâna curentă (galben). `‹` `›` schimbă anul (1900–2200), **Azi** te aduce înapoi.
- Fiecare căsuță e o săptămână, cu numărul și intervalul ei (S52, 21–27). Săptămâna stă în luna în care cade sâmbăta. Apasă pe ea ca să vezi zilele, să adaugi sau să modifici. Ce ai scris se salvează și când schimbi ziua sau închizi.
- **Arată zilele** comută între varianta cu cele 7 zile (luni–vineri mic, weekendul mare) și cea compactă.
- Dorințe: bifează ce ați văzut, `+` adaugă, creionul modifică sau șterge.

## Date
Datele de pe foile din 2026 sunt în `data.js`. Se adaugă o singură dată și nu se dublează; modificările tale au prioritate.
EtherCalc: https://calc.domainepublic.net/glo9m1jolj7l
Antet: `record_type,id,date,title,place,type,status,notes,updated_at,deleted`, cu `record_type` = `event`, `wish` sau `day`.
Dacă foaia are alt antet, aplicația nu o suprascrie. Evită editarea simultană pe două dispozitive și descarcă din când în când un CSV.

Fontul Jost este sub licența SIL Open Font License.
