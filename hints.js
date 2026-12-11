"use strict";

/* 依關鍵字判斷句子的情境，提供「補一句說明」的建議。
   只比對字詞，不理解語意；寧可不提示，也不要提示錯誤的情境，
   因此關鍵字盡量用片語，避開會誤中的短詞（例如「吐」會誤中「吐司」）。 */
(function(root){
  /* 由上往下取第一個符合的情境。順序有意義：
     「飯店在哪裡」要算問路而不是住宿，「一晚多少錢」要算住宿而不是價格。 */
  var ORDER = ["emergency", "medical", "diet", "transit", "directions", "lodging", "price", "ordering", "time"];

  /* 不以空格斷詞的語言（韓文的空格常被語音辨識省略）：去掉空白後做子字串比對。
     其他語言做整詞比對，避免 "nuts" 誤中 "minutes" 這類情況。 */
  var SUBSTRING_LANGS = { "zh-TW": true, ja: true, ko: true, th: true };
  /* 法文、西文使用者常省略重音。越南文的聲調會改變字義，不能移除。 */
  var STRIP_ACCENT_LANGS = { fr: true, es: true };

  /* 關鍵字寫法：結尾 * 表示字首比對；開頭 = 表示整句只有這幾個字 */
  var KEYWORDS = {
    "zh-TW": {
      emergency: ["救命", "報警", "叫警察", "救護車", "被偷", "小偷", "被搶", "搶劫", "不見了", "弄丟", "遺失", "車禍", "失火"],
      medical: ["痛", "疼", "發燒", "頭暈", "暈車", "想吐", "嘔吐", "拉肚子", "腹瀉", "看醫生", "不舒服", "感冒", "咳嗽", "買藥"],
      diet: ["過敏", "花生", "堅果", "不能吃", "不吃", "吃素", "素食", "清真", "麩質", "裡面有", "有沒有加", "有牛肉嗎", "有豬肉嗎", "有海鮮嗎", "有蛋嗎", "有奶嗎"],
      transit: ["車票", "機票", "船票", "買票", "單程", "來回票", "轉車", "轉乘", "末班", "下一班", "搭火車", "搭公車", "坐火車", "坐公車"],
      directions: ["怎麼走", "怎麼去", "怎麼到", "在哪裡", "在哪里", "在哪邊", "在哪兒", "=在哪", "迷路", "往哪"],
      lodging: ["訂房", "房間", "空房", "入住", "退房", "住宿", "飯店", "旅館", "民宿", "一晚", "兩晚", "住幾晚"],
      price: ["多少錢", "多少元", "價格", "價錢", "怎麼賣", "費用", "打折", "折扣", "便宜", "太貴"],
      ordering: ["點餐", "菜單", "我要點", "想點", "想吃", "外帶", "內用", "套餐", "一份", "兩份", "一杯", "兩杯", "一碗", "兩碗"],
      time: ["幾點", "什麼時候", "何時", "營業時間"]
    },
    en: {
      emergency: ["emergency", "call the police", "call police", "ambulance", "stolen", "robbed", "thief", "lost my", "accident"],
      medical: ["pain", "hurts", "headache", "stomachache", "fever", "dizzy", "vomit*", "diarrhea", "nauseous", "doctor", "medicine", "sick", "cough"],
      diet: ["allerg*", "peanut*", "nuts", "gluten", "vegetarian", "vegan", "halal", "contain", "contains", "can't eat", "cannot eat", "don't eat", "shellfish"],
      transit: ["ticket*", "one way", "round trip", "transfer", "next train", "next bus", "last train", "last bus", "which train", "which bus"],
      directions: ["where is", "where's", "where are the", "where can I find", "how do I get to", "how can I get to", "how to get to", "which way", "directions", "I'm lost", "I am lost", "how far"],
      lodging: ["room", "rooms", "check in", "hotel", "per night", "one night", "two nights"],
      price: ["how much is", "how much are", "how much does", "how much do", "how much for", "how much this", "=how much", "price", "prices", "cost", "costs", "discount", "cheaper", "expensive"],
      ordering: ["menu", "to order", "can I order", "I'd like to eat", "want to eat", "takeout", "take out", "takeaway", "take away", "for here", "I'll have", "a cup of", "a glass of"],
      time: ["what time", "when does", "when do", "when is", "when will", "opening hours", "business hours"]
    },
    ko: {
      emergency: ["경찰 불러", "경찰을 불러", "신고해", "구급차", "응급", "도둑", "훔쳐", "훔쳤", "도난", "잃어버렸", "강도", "살려 주세요", "살려주세요"],
      medical: ["아파요", "아픕니다", "아프", "두통", "복통", "어지러", "토할", "토했", "설사", "의사", "감기", "열이 나", "기침"],
      diet: ["알레르기", "알러지", "땅콩", "견과", "들어 있", "들어있", "못 먹", "안 먹", "채식", "할랄", "글루텐"],
      transit: ["승차권", "기차표", "버스표", "티켓", "편도", "왕복", "환승", "갈아타", "막차", "다음 열차", "다음 기차", "다음 버스"],
      directions: ["어디에 있", "어디 있", "어디예요", "어디에요", "어디입니까", "어디인가요", "어떻게 가", "가는 길", "길을 잃"],
      lodging: ["객실", "체크인", "체크아웃", "숙박", "방 예약", "빈방", "하룻밤", "1박", "2박", "호텔"],
      price: ["얼마예요", "얼마에요", "얼마입니까", "얼마인가", "얼마죠", "=얼마", "가격", "비싸", "할인", "깎아", "요금"],
      ordering: ["메뉴", "주문", "포장", "먹고 싶", "인분", "한 잔", "두 잔"],
      time: ["몇 시에", "몇 시부터", "몇 시까지", "몇 시예요", "언제", "영업시간"]
    },
    ja: {
      emergency: ["警察を呼", "救急車", "盗まれ", "泥棒", "なくしました", "失くしました", "無くしました", "なくした", "助けて", "強盗", "事故"],
      medical: ["痛い", "痛く", "痛み", "頭痛", "腹痛", "熱があ", "めまい", "吐き気", "吐きそう", "下痢", "医者", "気分が悪", "具合が悪", "風邪", "薬がほしい", "薬を買"],
      diet: ["アレルギー", "ピーナッツ", "落花生", "入っていますか", "入ってますか", "食べられません", "食べられない", "ベジタリアン", "ハラル", "グルテン"],
      transit: ["切符", "乗車券", "チケット", "片道", "往復", "乗り換え", "終電", "次の電車", "次のバス"],
      directions: ["どこですか", "どこにあり", "どこでしょう", "=どこ", "どうやって行", "行き方", "道に迷"],
      lodging: ["チェックイン", "チェックアウト", "部屋", "宿泊", "一泊", "1泊", "二泊", "2泊", "ホテル"],
      price: ["いくら", "値段", "価格", "料金", "割引", "安く"],
      ordering: ["注文", "メニュー", "持ち帰り", "テイクアウト", "食べたい", "一つください", "1つください", "二つください", "2つください", "人前"],
      time: ["何時に", "何時から", "何時まで", "何時です", "いつですか", "いつから", "いつまで", "営業時間"]
    },
    id: {
      emergency: ["panggil polisi", "ambulans", "dicuri", "pencuri", "kecopetan", "dirampok", "kehilangan", "hilang", "darurat", "kecelakaan"],
      medical: ["sakit kepala", "sakit perut", "sakit gigi", "saya sakit", "terasa sakit", "demam", "pusing", "muntah", "mual", "diare", "dokter", "batuk"],
      diet: ["alergi", "kacang", "tidak makan", "tidak bisa makan", "mengandung", "vegetarian", "halal", "gluten"],
      transit: ["tiket", "karcis", "sekali jalan", "pulang pergi", "transit", "kereta berikutnya", "bus berikutnya", "kereta terakhir", "bus terakhir"],
      directions: ["di mana", "dimana", "bagaimana cara ke", "bagaimana ke", "jalan ke", "arah ke", "tersesat"],
      lodging: ["kamar", "check in", "check out", "menginap", "penginapan", "hotel", "satu malam", "dua malam", "per malam"],
      price: ["harga*", "berapa ini", "berapa semuanya", "berapa totalnya", "=berapa", "diskon", "lebih murah", "mahal"],
      ordering: ["menu", "mau pesan", "ingin pesan", "memesan", "bungkus", "dibungkus", "makan di sini", "porsi", "mau makan", "ingin makan"],
      time: ["jam berapa", "pukul berapa", "kapan", "jam buka"]
    },
    vi: {
      emergency: ["gọi cảnh sát", "xe cứu thương", "cấp cứu", "bị trộm", "bị cướp", "bị mất", "mất hộ chiếu", "mất ví", "tai nạn", "cứu tôi"],
      medical: ["đau", "bị sốt", "chóng mặt", "buồn nôn", "bị nôn", "tiêu chảy", "bác sĩ", "bị ốm", "bị bệnh", "bị ho", "mua thuốc"],
      diet: ["dị ứng", "đậu phộng", "không ăn", "ăn chay", "có chứa", "gluten", "halal"],
      transit: ["mua vé", "vé tàu", "vé xe", "vé máy bay", "một chiều", "khứ hồi", "chuyển tàu", "đổi tàu", "chuyến cuối", "chuyến tiếp theo"],
      directions: ["ở đâu", "đường đến", "đường tới", "đi thế nào", "đi như thế nào", "làm sao để đến", "bị lạc", "lạc đường"],
      lodging: ["đặt phòng", "phòng trống", "nhận phòng", "trả phòng", "phòng đơn", "phòng đôi", "khách sạn", "một đêm", "hai đêm"],
      price: ["bao nhiêu tiền", "=bao nhiêu", "giá", "bớt", "rẻ hơn", "đắt"],
      ordering: ["thực đơn", "gọi món", "mang về", "muốn ăn", "muốn uống", "một phần", "hai phần", "một ly", "một cốc", "một tô"],
      time: ["mấy giờ", "khi nào", "lúc nào", "giờ mở cửa"]
    },
    th: {
      emergency: ["เรียกตำรวจ", "แจ้งตำรวจ", "รถพยาบาล", "ขโมย", "ถูกปล้น", "ช่วยด้วย", "ทำหาย", "หนังสือเดินทางหาย", "พาสปอร์ตหาย", "อุบัติเหตุ"],
      medical: ["ปวด", "เจ็บ", "เป็นไข้", "มีไข้", "เวียนหัว", "คลื่นไส้", "อาเจียน", "ท้องเสีย", "หาหมอ", "พบแพทย์", "ไม่สบาย", "ซื้อยา"],
      diet: ["แพ้", "ถั่วลิสง", "มีถั่ว", "ไม่กิน", "กินไม่ได้", "ทานไม่ได้", "มังสวิรัติ", "ฮาลาล", "กลูเตน"],
      transit: ["ตั๋ว", "เที่ยวเดียว", "ไปกลับ", "เปลี่ยนรถ", "ต่อรถ", "เที่ยวสุดท้าย", "ขบวนต่อไป"],
      directions: ["อยู่ที่ไหน", "อยู่ไหน", "ไปยังไง", "ไปอย่างไร", "หลงทาง", "ทางไป"],
      lodging: ["ห้องพัก", "ห้องว่าง", "จองห้อง", "เช็คอิน", "เช็กอิน", "เช็คเอาท์", "เช็กเอาต์", "ที่พัก", "โรงแรม", "หนึ่งคืน", "สองคืน", "คืนละ"],
      price: ["ราคา", "กี่บาท", "นี้เท่าไหร่", "นี้เท่าไร", "ทั้งหมดเท่าไหร่", "ทั้งหมดเท่าไร", "=เท่าไหร่", "=เท่าไหร่ครับ", "=เท่าไหร่คะ", "=เท่าไร", "ส่วนลด", "แพง"],
      ordering: ["เมนู", "สั่งอาหาร", "ขอสั่ง", "ใส่กล่อง", "ห่อกลับบ้าน", "อยากกิน", "อยากทาน", "หนึ่งแก้ว", "สองแก้ว"],
      time: ["กี่โมง", "เมื่อไหร่", "เมื่อไร", "เวลาเปิด"]
    },
    fr: {
      emergency: ["appeler la police", "appelez la police", "ambulance", "au secours", "m'a volé", "a volé mon", "a volé ma", "voleur", "j'ai perdu mon", "j'ai perdu ma", "j'ai perdu mes", "urgence", "accident"],
      medical: ["mal au", "mal à la", "mal aux", "fièvre", "vertiges", "vomi*", "diarrhée", "médecin", "malade", "nausée*", "douleur*", "médicament*"],
      diet: ["allergi*", "cacahuète*", "arachide*", "noix", "gluten", "végétarien*", "vegan", "halal", "je ne mange pas", "contient"],
      transit: ["billet*", "ticket*", "aller simple", "aller-retour", "correspondance", "prochain train", "prochain bus", "dernier train", "dernier bus"],
      directions: ["où est", "où sont", "où se trouve*", "comment aller", "pour aller à", "pour aller au", "je suis perdu", "je suis perdue"],
      lodging: ["chambre*", "hôtel", "une nuit", "deux nuits", "par nuit"],
      price: ["combien coûte*", "combien ça coûte", "combien est", "c'est combien", "ça fait combien", "=combien", "prix", "moins cher", "trop cher", "réduction"],
      ordering: ["menu", "commander", "à emporter", "sur place", "voudrais manger", "aimerais manger", "plat du jour"],
      time: ["quelle heure", "quand est-ce", "quand ouvre*", "quand ferme*", "quand commence*", "horaires"]
    },
    es: {
      emergency: ["llame a la policía", "llamar a la policía", "ambulancia", "me han robado", "me robaron", "ladrón", "he perdido mi", "he perdido el", "perdí mi", "emergencia", "accidente", "socorro", "auxilio"],
      medical: ["me duele*", "dolor", "fiebre", "mareado", "mareada", "vomit*", "diarrea", "médico", "doctor", "enfermo", "enferma", "náuseas", "medicina", "tos"],
      diet: ["alergi*", "alérgic*", "cacahuete*", "cacahuate*", "nueces", "gluten", "vegetarian*", "vegano", "vegana", "halal", "no puedo comer", "contiene"],
      transit: ["billete*", "boleto*", "solo ida", "ida y vuelta", "transbordo", "próximo tren", "próximo autobús", "último tren", "último autobús"],
      directions: ["dónde está", "dónde están", "dónde queda", "cómo llego", "cómo llegar", "cómo se va", "cómo voy", "estoy perdido", "estoy perdida", "me he perdido"],
      lodging: ["habitación", "habitaciones", "hotel", "alojamiento", "una noche", "dos noches", "por noche"],
      price: ["cuánto cuesta*", "cuánto es", "cuánto vale*", "cuánto cobra*", "=cuánto", "precio*", "descuento", "más barato", "muy caro"],
      ordering: ["menú", "la carta", "quiero pedir", "quisiera pedir", "para llevar", "quiero comer", "quisiera comer", "gustaría comer"],
      time: ["a qué hora", "qué hora", "cuándo abre*", "cuándo cierra*", "cuándo empieza*", "cuándo es", "horario*"]
    }
  };

  var PHRASES = {
    "zh-TW": {
      emergency: ["請幫我報警", "請幫我叫救護車", "我的東西不見了", "請找會說我語言的人"],
      medical: ["從今天開始的", "已經好幾天了", "我需要看醫生", "我需要買藥"],
      diet: ["我對這個過敏", "我不吃這個", "可以不要加嗎？", "我只是想確認"],
      transit: ["我要單程票", "我要來回票", "我想搭最快的班次", "需要轉車嗎？"],
      directions: ["我想走路去", "我想搭車去", "請指給我看地圖", "大概要多久？"],
      lodging: ["一個人住", "兩個人住", "住一晚", "有含早餐嗎？"],
      price: ["我問的是一個的價格", "我問的是全部的價格", "有含稅嗎？", "可以刷卡嗎？"],
      ordering: ["一人份就好", "我們要分著吃", "不要辣", "我要外帶"],
      time: ["我問的是今天", "我問的是明天", "我問的是開始的時間", "我問的是結束的時間"]
    },
    en: {
      emergency: ["Please call the police", "Please call an ambulance", "My things are missing", "Please find someone who speaks my language"],
      medical: ["It started today", "It has been several days", "I need to see a doctor", "I need to buy medicine"],
      diet: ["I am allergic to it", "I do not eat it", "Can you leave it out?", "I just want to check"],
      transit: ["I want a one-way ticket", "I want a round-trip ticket", "I want the fastest one", "Do I need to transfer?"],
      directions: ["I want to walk there", "I want to go by bus or train", "Please show me on the map", "About how long does it take?"],
      lodging: ["For one person", "For two people", "For one night", "Is breakfast included?"],
      price: ["I mean the price for one", "I mean the total price", "Is tax included?", "Can I pay by card?"],
      ordering: ["Just one portion", "We will share it", "Not spicy, please", "I want it to take away"],
      time: ["I mean today", "I mean tomorrow", "I mean the starting time", "I mean the ending time"]
    },
    ko: {
      emergency: ["경찰을 불러 주세요", "구급차를 불러 주세요", "제 물건이 없어졌어요", "제 언어를 하는 사람을 찾아 주세요"],
      medical: ["오늘부터 그래요", "며칠 됐어요", "진료를 받고 싶어요", "약을 사고 싶어요"],
      diet: ["저는 이것에 알레르기가 있어요", "저는 이것을 안 먹어요", "빼 주실 수 있나요?", "그냥 확인하고 싶어요"],
      transit: ["편도로 주세요", "왕복으로 주세요", "가장 빠른 것으로 주세요", "갈아타야 하나요?"],
      directions: ["걸어서 가고 싶어요", "버스나 지하철로 가고 싶어요", "지도에서 보여 주세요", "얼마나 걸려요?"],
      lodging: ["한 명이에요", "두 명이에요", "하룻밤 묵을 거예요", "조식이 포함되나요?"],
      price: ["한 개 가격을 묻는 거예요", "전체 가격을 묻는 거예요", "세금이 포함되나요?", "카드로 낼 수 있나요?"],
      ordering: ["1인분만 주세요", "나눠 먹을 거예요", "맵지 않게 해 주세요", "포장해 주세요"],
      time: ["오늘을 말하는 거예요", "내일을 말하는 거예요", "시작 시간을 묻는 거예요", "끝나는 시간을 묻는 거예요"]
    },
    ja: {
      emergency: ["警察を呼んでください", "救急車を呼んでください", "私の物がなくなりました", "私の言葉が話せる人を探してください"],
      medical: ["今日からです", "もう何日も続いています", "病院で診てもらいたいです", "薬を買いたいです"],
      diet: ["私はこれにアレルギーがあります", "私はこれを食べません", "抜いてもらえますか？", "確認したいだけです"],
      transit: ["片道をお願いします", "往復をお願いします", "一番早い便がいいです", "乗り換えは必要ですか？"],
      directions: ["歩いて行きたいです", "電車かバスで行きたいです", "地図で教えてください", "どのくらいかかりますか？"],
      lodging: ["一人です", "二人です", "一泊です", "朝食は付いていますか？"],
      price: ["一つの値段を聞いています", "全部の値段を聞いています", "税込みですか？", "カードで払えますか？"],
      ordering: ["一人分だけお願いします", "みんなで分けて食べます", "辛くしないでください", "持ち帰りにします"],
      time: ["今日のことです", "明日のことです", "始まる時間を聞いています", "終わる時間を聞いています"]
    },
    id: {
      emergency: ["Tolong panggil polisi", "Tolong panggil ambulans", "Barang saya hilang", "Tolong carikan orang yang bisa bahasa saya"],
      medical: ["Mulai hari ini", "Sudah beberapa hari", "Saya perlu ke dokter", "Saya perlu membeli obat"],
      diet: ["Saya alergi terhadap ini", "Saya tidak makan ini", "Bisakah tidak ditambahkan?", "Saya hanya ingin memastikan"],
      transit: ["Saya mau tiket sekali jalan", "Saya mau tiket pulang pergi", "Saya mau yang paling cepat", "Apakah perlu transit?"],
      directions: ["Saya ingin berjalan kaki", "Saya ingin naik bus atau kereta", "Tolong tunjukkan di peta", "Kira-kira berapa lama?"],
      lodging: ["Untuk satu orang", "Untuk dua orang", "Untuk satu malam", "Apakah termasuk sarapan?"],
      price: ["Maksud saya harga satu buah", "Maksud saya harga semuanya", "Apakah sudah termasuk pajak?", "Bisa bayar dengan kartu?"],
      ordering: ["Satu porsi saja", "Kami akan makan bersama", "Jangan pedas", "Saya mau dibungkus"],
      time: ["Maksud saya hari ini", "Maksud saya besok", "Maksud saya waktu mulainya", "Maksud saya waktu selesainya"]
    },
    vi: {
      emergency: ["Xin gọi cảnh sát giúp tôi", "Xin gọi xe cứu thương giúp tôi", "Đồ của tôi bị mất", "Xin tìm người nói được tiếng của tôi"],
      medical: ["Bắt đầu từ hôm nay", "Đã mấy ngày rồi", "Tôi cần gặp bác sĩ", "Tôi cần mua thuốc"],
      diet: ["Tôi bị dị ứng với món này", "Tôi không ăn món này", "Có thể không cho vào được không?", "Tôi chỉ muốn hỏi cho chắc"],
      transit: ["Tôi muốn vé một chiều", "Tôi muốn vé khứ hồi", "Tôi muốn chuyến nhanh nhất", "Có cần chuyển tàu xe không?"],
      directions: ["Tôi muốn đi bộ", "Tôi muốn đi xe buýt hoặc tàu", "Xin chỉ cho tôi trên bản đồ", "Mất khoảng bao lâu?"],
      lodging: ["Cho một người", "Cho hai người", "Ở một đêm", "Có bao gồm bữa sáng không?"],
      price: ["Tôi hỏi giá một cái", "Tôi hỏi giá tất cả", "Đã gồm thuế chưa?", "Trả bằng thẻ được không?"],
      ordering: ["Chỉ một phần thôi", "Chúng tôi sẽ ăn chung", "Xin đừng làm cay", "Tôi muốn mang về"],
      time: ["Ý tôi là hôm nay", "Ý tôi là ngày mai", "Tôi hỏi giờ bắt đầu", "Tôi hỏi giờ kết thúc"]
    },
    th: {
      emergency: ["ช่วยเรียกตำรวจ", "ช่วยเรียกรถพยาบาล", "ของของฉันหาย", "ช่วยหาคนที่พูดภาษาของฉันได้"],
      medical: ["เริ่มเป็นวันนี้", "เป็นมาหลายวันแล้ว", "ฉันต้องการพบแพทย์", "ฉันต้องการซื้อยา"],
      diet: ["ฉันแพ้สิ่งนี้", "ฉันไม่กินสิ่งนี้", "ไม่ใส่ได้ไหม", "ฉันแค่อยากถามให้แน่ใจ"],
      transit: ["ฉันต้องการตั๋วเที่ยวเดียว", "ฉันต้องการตั๋วไปกลับ", "ฉันต้องการเที่ยวที่เร็วที่สุด", "ต้องเปลี่ยนรถไหม"],
      directions: ["ฉันอยากเดินไป", "ฉันอยากไปโดยรถเมล์หรือรถไฟ", "ช่วยชี้ให้ดูบนแผนที่", "ใช้เวลาประมาณเท่าไหร่"],
      lodging: ["สำหรับหนึ่งคน", "สำหรับสองคน", "พักหนึ่งคืน", "รวมอาหารเช้าไหม"],
      price: ["ฉันถามราคาต่อชิ้น", "ฉันถามราคาทั้งหมด", "รวมภาษีแล้วหรือยัง", "จ่ายด้วยบัตรได้ไหม"],
      ordering: ["ขอแค่ที่เดียว", "เราจะแบ่งกันกิน", "ไม่เผ็ด", "ขอห่อกลับบ้าน"],
      time: ["ฉันหมายถึงวันนี้", "ฉันหมายถึงพรุ่งนี้", "ฉันถามเวลาเริ่ม", "ฉันถามเวลาสิ้นสุด"]
    },
    fr: {
      emergency: ["Appelez la police, s’il vous plaît", "Appelez une ambulance, s’il vous plaît", "Mes affaires ont disparu", "Trouvez quelqu’un qui parle ma langue, s’il vous plaît"],
      medical: ["Ça a commencé aujourd’hui", "Ça dure depuis plusieurs jours", "J’ai besoin de voir un médecin", "J’ai besoin d’acheter des médicaments"],
      diet: ["J’y suis allergique", "Je n’en mange pas", "Pouvez-vous ne pas en mettre ?", "Je veux juste vérifier"],
      transit: ["Je veux un aller simple", "Je veux un aller-retour", "Je veux le plus rapide", "Y a-t-il une correspondance ?"],
      directions: ["Je veux y aller à pied", "Je veux y aller en bus ou en train", "Montrez-moi sur le plan, s’il vous plaît", "Ça prend combien de temps environ ?"],
      lodging: ["Pour une personne", "Pour deux personnes", "Pour une nuit", "Le petit-déjeuner est-il compris ?"],
      price: ["Je demande le prix d’un seul", "Je demande le prix total", "Les taxes sont-elles comprises ?", "Puis-je payer par carte ?"],
      ordering: ["Une seule portion", "Nous allons partager", "Pas épicé, s’il vous plaît", "C’est pour emporter"],
      time: ["Je parle d’aujourd’hui", "Je parle de demain", "Je demande l’heure de début", "Je demande l’heure de fin"]
    },
    es: {
      emergency: ["Llame a la policía, por favor", "Llame a una ambulancia, por favor", "Mis cosas han desaparecido", "Busque a alguien que hable mi idioma, por favor"],
      medical: ["Empezó hoy", "Ya llevo varios días así", "Necesito ver a un médico", "Necesito comprar medicinas"],
      diet: ["Tengo alergia a esto", "No como esto", "¿Puede no ponerlo?", "Solo quiero comprobarlo"],
      transit: ["Quiero un billete de ida", "Quiero un billete de ida y vuelta", "Quiero el más rápido", "¿Hay que hacer transbordo?"],
      directions: ["Quiero ir a pie", "Quiero ir en autobús o en tren", "Muéstremelo en el mapa, por favor", "¿Cuánto se tarda más o menos?"],
      lodging: ["Para una persona", "Para dos personas", "Para una noche", "¿Incluye el desayuno?"],
      price: ["Pregunto el precio de uno", "Pregunto el precio total", "¿Están incluidos los impuestos?", "¿Puedo pagar con tarjeta?"],
      ordering: ["Solo una ración", "Vamos a compartirlo", "Sin picante, por favor", "Es para llevar"],
      time: ["Me refiero a hoy", "Me refiero a mañana", "Pregunto la hora de inicio", "Pregunto la hora de cierre"]
    }
  };

  function normalize(text, lang){
    var t = text.normalize("NFC").toLowerCase();
    if (STRIP_ACCENT_LANGS[lang]) t = t.normalize("NFD").replace(/\p{M}/gu, "");
    var gap = SUBSTRING_LANGS[lang] ? "" : " ";
    return t.replace(/[^\p{L}\p{M}\p{N}]+/gu, gap).trim();
  }

  function matches(text, keyword, lang){
    var body = normalize(keyword, lang);
    if (keyword.charAt(0) === "=") return text === body;
    if (SUBSTRING_LANGS[lang]) return text.indexOf(body) !== -1;
    var end = keyword.charAt(keyword.length - 1) === "*" ? "" : " ";
    return (" " + text + " ").indexOf(" " + body + end) !== -1;
  }

  /* 回傳情境名稱；沒有符合時回傳 null */
  function detectTopic(text, lang){
    var table = KEYWORDS[lang];
    if (!table) return null;
    var t = normalize(text, lang);
    for (var i = 0; i < ORDER.length; i++){
      var words = table[ORDER[i]];
      for (var j = 0; j < words.length; j++) if (matches(t, words[j], lang)) return ORDER[i];
    }
    return null;
  }

  /* 回傳建議補充的句子；沒有符合的情境時回傳空陣列 */
  function suggestHints(text, lang){
    var topic = detectTopic(text, lang);
    return topic ? PHRASES[lang][topic] : [];
  }

  var api = { ORDER: ORDER, KEYWORDS: KEYWORDS, PHRASES: PHRASES, detectTopic: detectTopic, suggestHints: suggestHints };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Hints = api;
})(this);
