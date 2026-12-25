/* ISO 3166-1 alpha-2 country dataset (code:name), bundled in code so the
   selector works offline, in demo mode, and without a geolocation service.
   Flags are derived from the code (regional-indicator emoji), never stored. */
const RAW =
"AD:Andorra|AE:United Arab Emirates|AF:Afghanistan|AG:Antigua and Barbuda|AI:Anguilla|AL:Albania|AM:Armenia|AO:Angola|AQ:Antarctica|AR:Argentina|AS:American Samoa|AT:Austria|AU:Australia|AW:Aruba|AX:Åland Islands|AZ:Azerbaijan|BA:Bosnia and Herzegovina|BB:Barbados|BD:Bangladesh|BE:Belgium|BF:Burkina Faso|BG:Bulgaria|BH:Bahrain|BI:Burundi|BJ:Benin|BL:Saint Barthélemy|BM:Bermuda|BN:Brunei|BO:Bolivia|BQ:Bonaire, Sint Eustatius and Saba|BR:Brazil|BS:Bahamas|BT:Bhutan|BV:Bouvet Island|BW:Botswana|BY:Belarus|BZ:Belize|CA:Canada|CC:Cocos (Keeling) Islands|CD:Congo (DRC)|CF:Central African Republic|CG:Congo|CH:Switzerland|CI:Côte d'Ivoire|CK:Cook Islands|CL:Chile|CM:Cameroon|CN:China|CO:Colombia|CR:Costa Rica|CU:Cuba|CV:Cabo Verde|CW:Curaçao|CX:Christmas Island|CY:Cyprus|CZ:Czechia|DE:Germany|DJ:Djibouti|DK:Denmark|DM:Dominica|DO:Dominican Republic|DZ:Algeria|EC:Ecuador|EE:Estonia|EG:Egypt|EH:Western Sahara|ER:Eritrea|ES:Spain|ET:Ethiopia|FI:Finland|FJ:Fiji|FK:Falkland Islands|FM:Micronesia|FO:Faroe Islands|FR:France|GA:Gabon|GB:United Kingdom|GD:Grenada|GE:Georgia|GF:French Guiana|GG:Guernsey|GH:Ghana|GI:Gibraltar|GL:Greenland|GM:Gambia|GN:Guinea|GP:Guadeloupe|GQ:Equatorial Guinea|GR:Greece|GS:South Georgia and the South Sandwich Islands|GT:Guatemala|GU:Guam|GW:Guinea-Bissau|GY:Guyana|HK:Hong Kong|HM:Heard Island and McDonald Islands|HN:Honduras|HR:Croatia|HT:Haiti|HU:Hungary|ID:Indonesia|IE:Ireland|IL:Israel|IM:Isle of Man|IN:India|IO:British Indian Ocean Territory|IQ:Iraq|IR:Iran|IS:Iceland|IT:Italy|JE:Jersey|JM:Jamaica|JO:Jordan|JP:Japan|KE:Kenya|KG:Kyrgyzstan|KH:Cambodia|KI:Kiribati|KM:Comoros|KN:Saint Kitts and Nevis|KP:North Korea|KR:South Korea|KW:Kuwait|KY:Cayman Islands|KZ:Kazakhstan|LA:Laos|LB:Lebanon|LC:Saint Lucia|LI:Liechtenstein|LK:Sri Lanka|LR:Liberia|LS:Lesotho|LT:Lithuania|LU:Luxembourg|LV:Latvia|LY:Libya|MA:Morocco|MC:Monaco|MD:Moldova|ME:Montenegro|MF:Saint Martin|MG:Madagascar|MH:Marshall Islands|MK:North Macedonia|ML:Mali|MM:Myanmar|MN:Mongolia|MO:Macao|MP:Northern Mariana Islands|MQ:Martinique|MR:Mauritania|MS:Montserrat|MT:Malta|MU:Mauritius|MV:Maldives|MW:Malawi|MX:Mexico|MY:Malaysia|MZ:Mozambique|NA:Namibia|NC:New Caledonia|NE:Niger|NF:Norfolk Island|NG:Nigeria|NI:Nicaragua|NL:Netherlands|NO:Norway|NP:Nepal|NR:Nauru|NU:Niue|NZ:New Zealand|OM:Oman|PA:Panama|PE:Peru|PF:French Polynesia|PG:Papua New Guinea|PH:Philippines|PK:Pakistan|PL:Poland|PM:Saint Pierre and Miquelon|PN:Pitcairn|PR:Puerto Rico|PS:Palestine|PT:Portugal|PW:Palau|PY:Paraguay|QA:Qatar|RE:Réunion|RO:Romania|RS:Serbia|RU:Russia|RW:Rwanda|SA:Saudi Arabia|SB:Solomon Islands|SC:Seychelles|SD:Sudan|SE:Sweden|SG:Singapore|SH:Saint Helena|SI:Slovenia|SJ:Svalbard and Jan Mayen|SK:Slovakia|SL:Sierra Leone|SM:San Marino|SN:Senegal|SO:Somalia|SR:Suriname|SS:South Sudan|ST:Sao Tome and Principe|SV:El Salvador|SX:Sint Maarten|SY:Syria|SZ:Eswatini|TC:Turks and Caicos Islands|TD:Chad|TF:French Southern Territories|TG:Togo|TH:Thailand|TJ:Tajikistan|TK:Tokelau|TL:Timor-Leste|TM:Turkmenistan|TN:Tunisia|TO:Tonga|TR:Türkiye|TT:Trinidad and Tobago|TV:Tuvalu|TW:Taiwan|TZ:Tanzania|UA:Ukraine|UG:Uganda|UM:U.S. Minor Outlying Islands|US:United States|UY:Uruguay|UZ:Uzbekistan|VA:Vatican City|VC:Saint Vincent and the Grenadines|VE:Venezuela|VG:British Virgin Islands|VI:U.S. Virgin Islands|VN:Vietnam|VU:Vanuatu|WF:Wallis and Futuna|WS:Samoa|YE:Yemen|YT:Mayotte|ZA:South Africa|ZM:Zambia|ZW:Zimbabwe";

export interface Country { code: string; name: string }
export const COUNTRIES: Country[] = RAW.split("|").map((p) => {
  const i = p.indexOf(":");
  return { code: p.slice(0, i), name: p.slice(i + 1) };
}).sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
export const countryByCode = (code?: string | null): Country | null =>
  code ? BY_CODE.get(code.trim().toUpperCase()) ?? null : null;
export const isValidCountryCode = (code?: string | null): boolean => !!countryByCode(code);

/* Regional-indicator flag emoji from the alpha-2 code. */
export function flagEmoji(code?: string | null): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "🌐";
  return [...code.toUpperCase()].map((ch) => String.fromCodePoint(0x1f1e6 + ch.charCodeAt(0) - 65)).join("");
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function searchCountries(q: string): Country[] {
  const needle = norm(q.trim());
  if (!needle) return COUNTRIES;
  return COUNTRIES.filter((c) => norm(c.name).includes(needle) || c.code.toLowerCase() === needle
    || c.code.toLowerCase().startsWith(needle));
}

/* Countries mostly/entirely in the Southern Hemisphere (seasons flipped). */
export const SOUTHERN = new Set(["AQ","AR","AU","BO","BW","CL","FJ","FK","GS","KI","LS","MG","MU","MW","MZ","NA","NC","NZ","PE","PF","PY","RE","SB","SH","SZ","TF","TO","TV","UY","VU","WS","ZA","ZM","ZW"]);
/* Equatorial countries where four temperate seasons don't apply. */
export const TROPICAL = new Set(["BN","CG","EC","GA","GQ","ID","KE","KI","MH","MY","NR","PG","SB","SG","SO","ST","TL","UG"]);
export type Hemisphere = "north" | "south" | "tropical";
export const hemisphereOf = (code?: string | null): Hemisphere =>
  !code ? "north" : TROPICAL.has(code.toUpperCase()) ? "tropical"
    : SOUTHERN.has(code.toUpperCase()) ? "south" : "north";

/* Saved preference always wins over detection; detection only supplies a
   default; admin fallback is last. Invalid codes are ignored. */
export function resolveCountryPreference(opts: {
  saved?: string | null; detected?: string | null; fallback?: string | null;
}): { code: string | null; source: "saved" | "ip_detected" | "fallback" | null } {
  if (isValidCountryCode(opts.saved)) return { code: opts.saved!.toUpperCase(), source: "saved" };
  if (isValidCountryCode(opts.detected)) return { code: opts.detected!.toUpperCase(), source: "ip_detected" };
  if (isValidCountryCode(opts.fallback)) return { code: opts.fallback!.toUpperCase(), source: "fallback" };
  return { code: null, source: null };
}

/* Validate a geo header value. Only the deployment platform's own header,
   read server-side, may be passed here — never client-supplied input. */
export function parseDetectedCountry(headerValue: string | null | undefined): string | null {
  if (!headerValue) return null;
  const code = headerValue.trim().toUpperCase();
  return isValidCountryCode(code) ? code : null;
}
