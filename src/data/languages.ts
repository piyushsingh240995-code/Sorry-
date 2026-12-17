export type LanguageRegion =
  | 'South Asia'
  | 'East Asia'
  | 'Southeast Asia'
  | 'Middle East & Central Asia'
  | 'Europe'
  | 'Africa'
  | 'Americas & Pacific';

export interface SorryEntry {
  id: number;
  language: string;
  nativeName: string;
  text: string;
  romanized: string;
  region: LanguageRegion;
  langCode: string;
  rtl?: boolean;
}

export const REGIONS: readonly ('All' | LanguageRegion)[] = [
  'All',
  'South Asia',
  'East Asia',
  'Southeast Asia',
  'Middle East & Central Asia',
  'Europe',
  'Africa',
  'Americas & Pacific',
] as const;

export const SORRYS: SorryEntry[] = [
  // South Asia (27)
  { id: 1, language: 'Hindi', nativeName: 'हिन्दी', text: 'मुझे माफ़ कर दो', romanized: 'Mujhe maaf kar do', region: 'South Asia', langCode: 'hi-IN' },
  { id: 2, language: 'Nepali', nativeName: 'नेपाली', text: 'मलाई माफ गर', romanized: 'Malai maaf gara', region: 'South Asia', langCode: 'ne-NP' },
  { id: 3, language: 'Urdu', nativeName: 'اردو', text: 'مجھے معاف کر دو', romanized: 'Mujhe maaf kar do', region: 'South Asia', langCode: 'ur-PK', rtl: true },
  { id: 4, language: 'Bengali', nativeName: 'বাংলা', text: 'আমি দুঃখিত', romanized: 'Ami dukkhito', region: 'South Asia', langCode: 'bn-IN' },
  { id: 5, language: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', text: 'ਮੈਨੂੰ ਮਾਫ਼ ਕਰ ਦਿਓ', romanized: 'Mainu maaf kar dio', region: 'South Asia', langCode: 'pa-IN' },
  { id: 6, language: 'Gujarati', nativeName: 'ગુજરાતી', text: 'મને માફ કરો', romanized: 'Mane maaf karo', region: 'South Asia', langCode: 'gu-IN' },
  { id: 7, language: 'Marathi', nativeName: 'मराठी', text: 'मला माफ कर', romanized: 'Mala maaf kar', region: 'South Asia', langCode: 'mr-IN' },
  { id: 8, language: 'Tamil', nativeName: 'தமிழ்', text: 'என்னை மன்னித்துவிடு', romanized: 'Ennai mannithuvidu', region: 'South Asia', langCode: 'ta-IN' },
  { id: 9, language: 'Telugu', nativeName: 'తెలుగు', text: 'నన్ను క్షమించు', romanized: 'Nannu kshaminchu', region: 'South Asia', langCode: 'te-IN' },
  { id: 10, language: 'Kannada', nativeName: 'ಕನ್ನಡ', text: 'ನನ್ನನ್ನು ಕ್ಷಮಿಸು', romanized: 'Nannannu kshamisu', region: 'South Asia', langCode: 'kn-IN' },
  { id: 11, language: 'Malayalam', nativeName: 'മലയാളം', text: 'എന്നോട് ക്ഷമിക്കൂ', romanized: 'Ennodu kshamikku', region: 'South Asia', langCode: 'ml-IN' },
  { id: 12, language: 'Odia', nativeName: 'ଓଡ଼ିଆ', text: 'ମୋତେ କ୍ଷମା କର', romanized: 'Mote kshama kara', region: 'South Asia', langCode: 'or-IN' },
  { id: 13, language: 'Assamese', nativeName: 'অসমীয়া', text: 'মোক ক্ষমা কৰিবা', romanized: 'Mok khoma koriba', region: 'South Asia', langCode: 'as-IN' },
  { id: 14, language: 'Sanskrit', nativeName: 'संस्कृतम्', text: 'क्षमस्व माम्', romanized: 'Kshamasva maam', region: 'South Asia', langCode: 'sa-IN' },
  { id: 15, language: 'Maithili', nativeName: 'मैथिली', text: 'हमरा माफ करू', romanized: 'Hamra maaf karu', region: 'South Asia', langCode: 'mai-IN' },
  { id: 16, language: 'Bhojpuri', nativeName: 'भोजपुरी', text: 'हमके माफ़ कर द', romanized: 'Hamke maaf kar da', region: 'South Asia', langCode: 'bho-IN' },
  { id: 17, language: 'Konkani', nativeName: 'कोंकणी', text: 'म्हाका माफ कर', romanized: 'Mhaka maaf kar', region: 'South Asia', langCode: 'kok-IN' },
  { id: 18, language: 'Dogri', nativeName: 'डोगरी', text: 'मिगी माफ करी देओ', romanized: 'Migi maaf kari deo', region: 'South Asia', langCode: 'doi-IN' },
  { id: 19, language: 'Nepal Bhasa', nativeName: 'नेपाल भाषा', text: 'जितः क्षमा यानादिसँ', romanized: 'Jita kshama yanadisan', region: 'South Asia', langCode: 'new-NP' },
  { id: 20, language: 'Rajasthani', nativeName: 'राजस्थानी', text: 'मने माफ कर दे', romanized: 'Mane maaf kar de', region: 'South Asia', langCode: 'raj-IN' },
  { id: 21, language: 'Sindhi', nativeName: 'سنڌي', text: 'مون کي معاف ڪجو', romanized: 'Mun khe maaf kajo', region: 'South Asia', langCode: 'sd-IN', rtl: true },
  { id: 22, language: 'Kashmiri', nativeName: 'कॉशुर', text: 'म्य कर् माफ', romanized: 'Mye kar maaf', region: 'South Asia', langCode: 'ks-IN' },
  { id: 23, language: 'Manipuri', nativeName: 'মৈতৈলোন্', text: 'ঐবু ঙাকপীয়ু', romanized: 'Eibu ngakpiyu', region: 'South Asia', langCode: 'mni-IN' },
  { id: 24, language: 'Sinhala', nativeName: 'සිංහල', text: 'මට සමාවෙන්න', romanized: 'Mata samawenna', region: 'South Asia', langCode: 'si-LK' },
  { id: 25, language: 'Dzongkha', nativeName: 'རྫོང་ཁ', text: 'ང་ལུ་དགོངས་མ་ཁྲེལ', romanized: 'Nga lu gongma threl', region: 'South Asia', langCode: 'dz-BT' },
  { id: 26, language: 'Tulu', nativeName: 'ತುಳು', text: 'ಎನನ್ ಮಾಪು ಮಲ್ಪು', romanized: 'Enan maapu malpu', region: 'South Asia', langCode: 'tcy-IN' },
  { id: 27, language: 'Garhwali', nativeName: 'गढ़वळि', text: 'मैते माफ करी द्या', romanized: 'Maite maaf kari dya', region: 'South Asia', langCode: 'gbm-IN' },

  // Europe (38)
  { id: 28, language: 'English', nativeName: 'English', text: "I'm sorry", romanized: "I'm sorry", region: 'Europe', langCode: 'en-US' },
  { id: 29, language: 'French', nativeName: 'Français', text: 'Je suis désolé', romanized: 'Je suis désolé', region: 'Europe', langCode: 'fr-FR' },
  { id: 30, language: 'Spanish', nativeName: 'Español', text: 'Lo siento', romanized: 'Lo siento', region: 'Europe', langCode: 'es-ES' },
  { id: 31, language: 'Italian', nativeName: 'Italiano', text: 'Mi dispiace', romanized: 'Mi dispiace', region: 'Europe', langCode: 'it-IT' },
  { id: 32, language: 'Portuguese', nativeName: 'Português', text: 'Desculpa', romanized: 'Desculpa', region: 'Europe', langCode: 'pt-PT' },
  { id: 33, language: 'German', nativeName: 'Deutsch', text: 'Es tut mir leid', romanized: 'Es tut mir leid', region: 'Europe', langCode: 'de-DE' },
  { id: 34, language: 'Dutch', nativeName: 'Nederlands', text: 'Het spijt me', romanized: 'Het spijt me', region: 'Europe', langCode: 'nl-NL' },
  { id: 35, language: 'Swedish', nativeName: 'Svenska', text: 'Förlåt mig', romanized: 'Förlåt mig', region: 'Europe', langCode: 'sv-SE' },
  { id: 36, language: 'Norwegian', nativeName: 'Norsk', text: 'Jeg beklager', romanized: 'Jeg beklager', region: 'Europe', langCode: 'nb-NO' },
  { id: 37, language: 'Danish', nativeName: 'Dansk', text: 'Undskyld mig', romanized: 'Undskyld mig', region: 'Europe', langCode: 'da-DK' },
  { id: 38, language: 'Finnish', nativeName: 'Suomi', text: 'Olen pahoillani', romanized: 'Olen pahoillani', region: 'Europe', langCode: 'fi-FI' },
  { id: 39, language: 'Icelandic', nativeName: 'Íslenska', text: 'Fyrirgefðu mér', romanized: 'Fyrirgefðu mér', region: 'Europe', langCode: 'is-IS' },
  { id: 40, language: 'Irish', nativeName: 'Gaeilge', text: 'Tá brón orm', romanized: 'Tá brón orm', region: 'Europe', langCode: 'ga-IE' },
  { id: 41, language: 'Welsh', nativeName: 'Cymraeg', text: 'Mae’n ddrwg gen i', romanized: "Mae'n ddrwg gen i", region: 'Europe', langCode: 'cy-GB' },
  { id: 42, language: 'Scottish Gaelic', nativeName: 'Gàidhlig', text: 'Tha mi duilich', romanized: 'Tha mi duilich', region: 'Europe', langCode: 'gd-GB' },
  { id: 43, language: 'Catalan', nativeName: 'Català', text: 'Ho sento', romanized: 'Ho sento', region: 'Europe', langCode: 'ca-ES' },
  { id: 44, language: 'Galician', nativeName: 'Galego', text: 'Síntoo moito', romanized: 'Síntoo moito', region: 'Europe', langCode: 'gl-ES' },
  { id: 45, language: 'Basque', nativeName: 'Euskara', text: 'Sentitzen dut', romanized: 'Sentitzen dut', region: 'Europe', langCode: 'eu-ES' },
  { id: 46, language: 'Romanian', nativeName: 'Română', text: 'Îmi pare rău', romanized: 'Îmi pare rău', region: 'Europe', langCode: 'ro-RO' },
  { id: 47, language: 'Polish', nativeName: 'Polski', text: 'Przepraszam', romanized: 'Przepraszam', region: 'Europe', langCode: 'pl-PL' },
  { id: 48, language: 'Czech', nativeName: 'Čeština', text: 'Omlouvám se', romanized: 'Omlouvám se', region: 'Europe', langCode: 'cs-CZ' },
  { id: 49, language: 'Slovak', nativeName: 'Slovenčina', text: 'Prepáč mi', romanized: 'Prepáč mi', region: 'Europe', langCode: 'sk-SK' },
  { id: 50, language: 'Hungarian', nativeName: 'Magyar', text: 'Sajnálom', romanized: 'Sajnálom', region: 'Europe', langCode: 'hu-HU' },
  { id: 51, language: 'Russian', nativeName: 'Русский', text: 'Прости меня', romanized: 'Prosti menya', region: 'Europe', langCode: 'ru-RU' },
  { id: 52, language: 'Ukrainian', nativeName: 'Українська', text: 'Вибач мені', romanized: 'Vybach meni', region: 'Europe', langCode: 'uk-UA' },
  { id: 53, language: 'Belarusian', nativeName: 'Беларуская', text: 'Прабач мне', romanized: 'Prabach mne', region: 'Europe', langCode: 'be-BY' },
  { id: 54, language: 'Bulgarian', nativeName: 'Български', text: 'Съжалявам', romanized: 'Sazhalyavam', region: 'Europe', langCode: 'bg-BG' },
  { id: 55, language: 'Serbian', nativeName: 'Српски', text: 'Жао ми је', romanized: 'Žao mi je', region: 'Europe', langCode: 'sr-RS' },
  { id: 56, language: 'Croatian', nativeName: 'Hrvatski', text: 'Oprosti mi', romanized: 'Oprosti mi', region: 'Europe', langCode: 'hr-HR' },
  { id: 57, language: 'Bosnian', nativeName: 'Bosanski', text: 'Izvini mi', romanized: 'Izvini mi', region: 'Europe', langCode: 'bs-BA' },
  { id: 58, language: 'Slovenian', nativeName: 'Slovenščina', text: 'Žal mi je', romanized: 'Žal mi je', region: 'Europe', langCode: 'sl-SI' },
  { id: 59, language: 'Macedonian', nativeName: 'Македонски', text: 'Жал ми е', romanized: 'Žal mi e', region: 'Europe', langCode: 'mk-MK' },
  { id: 60, language: 'Greek', nativeName: 'Ελληνικά', text: 'Συγγνώμη', romanized: 'Syngnomi', region: 'Europe', langCode: 'el-GR' },
  { id: 61, language: 'Albanian', nativeName: 'Shqip', text: 'Më fal', romanized: 'Më fal', region: 'Europe', langCode: 'sq-AL' },
  { id: 62, language: 'Lithuanian', nativeName: 'Lietuvių', text: 'Atsiprašau', romanized: 'Atsiprašau', region: 'Europe', langCode: 'lt-LT' },
  { id: 63, language: 'Latvian', nativeName: 'Latviešu', text: 'Man žēl', romanized: 'Man žēl', region: 'Europe', langCode: 'lv-LV' },
  { id: 64, language: 'Estonian', nativeName: 'Eesti', text: 'Mul on kahju', romanized: 'Mul on kahju', region: 'Europe', langCode: 'et-EE' },
  { id: 65, language: 'Maltese', nativeName: 'Malti', text: 'Jiddispjaċini', romanized: 'Jiddispjaċini', region: 'Europe', langCode: 'mt-MT' },

  // Extra Europe & Historical/Regional (5)
  { id: 66, language: 'Luxembourgish', nativeName: 'Lëtzebuergesch', text: 'Et deet mir leed', romanized: 'Et deet mir leed', region: 'Europe', langCode: 'lb-LU' },
  { id: 67, language: 'Corsican', nativeName: 'Corsu', text: 'Scusatemi', romanized: 'Scusatemi', region: 'Europe', langCode: 'co-FR' },
  { id: 68, language: 'Frisian', nativeName: 'Frysk', text: 'It spyt my', romanized: 'It spyt my', region: 'Europe', langCode: 'fy-NL' },
  { id: 69, language: 'Latin', nativeName: 'Latina', text: 'Me paenitet', romanized: 'Me paenitet', region: 'Europe', langCode: 'la' },
  { id: 70, language: 'Esperanto', nativeName: 'Esperanto', text: 'Mi bedaŭras', romanized: 'Mi bedaŭras', region: 'Europe', langCode: 'eo' },

  // East Asia (6)
  { id: 71, language: 'Japanese', nativeName: '日本語', text: 'ごめんなさい', romanized: 'Gomennasai', region: 'East Asia', langCode: 'ja-JP' },
  { id: 72, language: 'Korean', nativeName: '한국어', text: '미안해요', romanized: 'Mianhaeyo', region: 'East Asia', langCode: 'ko-KR' },
  { id: 73, language: 'Mandarin Chinese', nativeName: '中文', text: '对不起', romanized: 'Duìbuqǐ', region: 'East Asia', langCode: 'zh-CN' },
  { id: 74, language: 'Cantonese', nativeName: '粵語', text: '對唔住', romanized: 'Deoi m zyu', region: 'East Asia', langCode: 'zh-HK' },
  { id: 75, language: 'Mongolian', nativeName: 'Монгол', text: 'Уучлаарай', romanized: 'Uuchlaarai', region: 'East Asia', langCode: 'mn-MN' },
  { id: 76, language: 'Tibetan', nativeName: 'བོད་སྐད', text: 'དགོངས་དག', romanized: 'Gong-dag', region: 'East Asia', langCode: 'bo-CN' },

  // Southeast Asia (11)
  { id: 77, language: 'Thai', nativeName: 'ไทย', text: 'ขอโทษนะ', romanized: 'Kho thot na', region: 'Southeast Asia', langCode: 'th-TH' },
  { id: 78, language: 'Vietnamese', nativeName: 'Tiếng Việt', text: 'Xin lỗi', romanized: 'Xin lỗi', region: 'Southeast Asia', langCode: 'vi-VN' },
  { id: 79, language: 'Indonesian', nativeName: 'Bahasa Indonesia', text: 'Maafkan aku', romanized: 'Maafkan aku', region: 'Southeast Asia', langCode: 'id-ID' },
  { id: 80, language: 'Malay', nativeName: 'Bahasa Melayu', text: 'Saya minta maaf', romanized: 'Saya minta maaf', region: 'Southeast Asia', langCode: 'ms-MY' },
  { id: 81, language: 'Filipino', nativeName: 'Filipino', text: 'Patawad na', romanized: 'Patawad na', region: 'Southeast Asia', langCode: 'fil-PH' },
  { id: 82, language: 'Cebuano', nativeName: 'Cebuano', text: 'Pasayloa ko', romanized: 'Pasayloa ko', region: 'Southeast Asia', langCode: 'ceb-PH' },
  { id: 83, language: 'Javanese', nativeName: 'Basa Jawa', text: 'Nyuwun pangapura', romanized: 'Nyuwun pangapura', region: 'Southeast Asia', langCode: 'jv-ID' },
  { id: 84, language: 'Sundanese', nativeName: 'Basa Sunda', text: 'Hapunten abdi', romanized: 'Hapunten abdi', region: 'Southeast Asia', langCode: 'su-ID' },
  { id: 85, language: 'Khmer', nativeName: 'ខ្មែរ', text: 'សូមទោស', romanized: 'Som toh', region: 'Southeast Asia', langCode: 'km-KH' },
  { id: 86, language: 'Lao', nativeName: 'ລາວ', text: 'ຂໍໂທດ', romanized: 'Kho thot', region: 'Southeast Asia', langCode: 'lo-LA' },
  { id: 87, language: 'Burmese', nativeName: 'မြန်မာဘာသာ', text: 'တောင်းပန်ပါတယ်', romanized: 'Taung pan par tel', region: 'Southeast Asia', langCode: 'my-MM' },

  // Middle East & Central Asia (12)
  { id: 88, language: 'Arabic', nativeName: 'العربية', text: 'أنا آسف', romanized: 'Ana aasif', region: 'Middle East & Central Asia', langCode: 'ar-SA', rtl: true },
  { id: 89, language: 'Persian', nativeName: 'فارسی', text: 'متاسفم', romanized: 'Moteasefam', region: 'Middle East & Central Asia', langCode: 'fa-IR', rtl: true },
  { id: 90, language: 'Turkish', nativeName: 'Türkçe', text: 'Özür dilerim', romanized: 'Özür dilerim', region: 'Middle East & Central Asia', langCode: 'tr-TR' },
  { id: 91, language: 'Hebrew', nativeName: 'עברית', text: 'אני מצטער', romanized: 'Ani mitztaer', region: 'Middle East & Central Asia', langCode: 'he-IL', rtl: true },
  { id: 92, language: 'Kurdish', nativeName: 'Kurdî', text: 'Bibore min', romanized: 'Bibore min', region: 'Middle East & Central Asia', langCode: 'ku-TR' },
  { id: 93, language: 'Pashto', nativeName: 'پښتو', text: 'زه بخښنه غواړم', romanized: 'Za bakhana ghwaram', region: 'Middle East & Central Asia', langCode: 'ps-AF', rtl: true },
  { id: 94, language: 'Georgian', nativeName: 'ქართული', text: 'მაპატიე', romanized: 'Mapatie', region: 'Middle East & Central Asia', langCode: 'ka-GE' },
  { id: 95, language: 'Armenian', nativeName: 'Հայերեն', text: 'Կներես ինձ', romanized: 'Kneres indz', region: 'Middle East & Central Asia', langCode: 'hy-AM' },
  { id: 96, language: 'Azerbaijani', nativeName: 'Azərbaycan', text: 'Üzr istəyirəm', romanized: 'Üzr istəyirəm', region: 'Middle East & Central Asia', langCode: 'az-AZ' },
  { id: 97, language: 'Kazakh', nativeName: 'Қазақша', text: 'Кешірші мені', romanized: 'Keshirshi meni', region: 'Middle East & Central Asia', langCode: 'kk-KZ' },
  { id: 98, language: 'Uzbek', nativeName: 'Oʻzbekcha', text: 'Kechirasiz', romanized: 'Kechirasiz', region: 'Middle East & Central Asia', langCode: 'uz-UZ' },
  { id: 99, language: 'Tajik', nativeName: 'Тоҷикӣ', text: 'Маро бубахш', romanized: 'Maro bubakhsh', region: 'Middle East & Central Asia', langCode: 'tg-TJ' },

  // Africa (11)
  { id: 100, language: 'Swahili', nativeName: 'Kiswahili', text: 'Samahani sana', romanized: 'Samahani sana', region: 'Africa', langCode: 'sw-KE' },
  { id: 101, language: 'Amharic', nativeName: 'አማርኛ', text: 'ይቅርታ አድርጊልኝ', romanized: 'Yikirta adirgilign', region: 'Africa', langCode: 'am-ET' },
  { id: 102, language: 'Yoruba', nativeName: 'Yorùbá', text: 'Má bínú', romanized: 'Ma binu', region: 'Africa', langCode: 'yo-NG' },
  { id: 103, language: 'Igbo', nativeName: 'Igbo', text: 'Ndo biko', romanized: 'Ndo biko', region: 'Africa', langCode: 'ig-NG' },
  { id: 104, language: 'Hausa', nativeName: 'Hausa', text: 'Yi haƙuri', romanized: 'Yi hakuri', region: 'Africa', langCode: 'ha-NG' },
  { id: 105, language: 'Zulu', nativeName: 'isiZulu', text: 'Ngiyaxolisa', romanized: 'Ngiyaxolisa', region: 'Africa', langCode: 'zu-ZA' },
  { id: 106, language: 'Xhosa', nativeName: 'isiXhosa', text: 'Ndicela uxolo', romanized: 'Ndicela uxolo', region: 'Africa', langCode: 'xh-ZA' },
  { id: 107, language: 'Afrikaans', nativeName: 'Afrikaans', text: 'Ek is jammer', romanized: 'Ek is jammer', region: 'Africa', langCode: 'af-ZA' },
  { id: 108, language: 'Somali', nativeName: 'Soomaali', text: 'Waan ka xumahay', romanized: 'Waan ka xumahay', region: 'Africa', langCode: 'so-SO' },
  { id: 109, language: 'Malagasy', nativeName: 'Malagasy', text: 'Miala tsiny aho', romanized: 'Miala tsiny aho', region: 'Africa', langCode: 'mg-MG' },
  { id: 110, language: 'Shona', nativeName: 'chiShona', text: 'Ndine urombo', romanized: 'Ndine urombo', region: 'Africa', langCode: 'sn-ZW' },

  // Americas & Pacific (7)
  { id: 111, language: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', text: 'Mwen regrèt', romanized: 'Mwen regrèt', region: 'Americas & Pacific', langCode: 'ht-HT' },
  { id: 112, language: 'Quechua', nativeName: 'Runasimi', text: 'Pampachaway', romanized: 'Pampachaway', region: 'Americas & Pacific', langCode: 'qu-PE' },
  { id: 113, language: 'Guarani', nativeName: 'Avañe’ẽ', text: 'Che ñyrõmi', romanized: 'Che nyromi', region: 'Americas & Pacific', langCode: 'gn-PY' },
  { id: 114, language: 'Hawaiian', nativeName: 'ʻŌlelo Hawaiʻi', text: 'E kala mai iaʻu', romanized: "E kala mai ia'u", region: 'Americas & Pacific', langCode: 'haw-US' },
  { id: 115, language: 'Māori', nativeName: 'Te Reo Māori', text: 'Aroha mai', romanized: 'Aroha mai', region: 'Americas & Pacific', langCode: 'mi-NZ' },
  { id: 116, language: 'Samoan', nativeName: 'Gagana Sāmoa', text: 'Faʻamāgalo mai', romanized: 'Faamagalo mai', region: 'Americas & Pacific', langCode: 'sm-WS' },
  { id: 117, language: 'Fijian', nativeName: 'Vosa Vakaviti', text: 'Vosoti au', romanized: 'Vosoti au', region: 'Americas & Pacific', langCode: 'fj-FJ' },
];
