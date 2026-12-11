"use strict";
/* 執行：node --test tests/hints.test.js */
const test = require("node:test");
const assert = require("node:assert/strict");
const { ORDER, KEYWORDS, PHRASES, detectTopic, suggestHints } = require("../hints.js");

const CASES = {
  "zh-TW": {
    emergency: ["我的護照不見了", "請幫我叫救護車"],
    medical: ["我肚子很痛", "我發燒了"],
    diet: ["這道菜有花生嗎？", "我對蝦子過敏"],
    transit: ["我要買票去京都", "這張車票多少錢"],
    directions: ["請問車站怎麼走？", "飯店在哪裡", "醫院在哪裡", "火車站怎麼去"],
    lodging: ["還有空房嗎", "一晚多少錢"],
    price: ["這個多少錢？", "可以便宜一點嗎"],
    ordering: ["可以給我菜單嗎", "我想吃拉麵"],
    time: ["你們幾點關門", "早餐是什麼時候"],
    none: ["你好", "謝謝你", "今天天氣很好", "我從台灣來", "我喜歡吐司", "你叫什麼名字", "需要多久"]
  },
  en: {
    emergency: ["Someone stole it, call the police", "I lost my passport"],
    medical: ["My stomach hurts"],
    diet: ["Does this contain peanuts?", "I can’t eat pork"],
    transit: ["Two tickets to Boston"],
    directions: ["Where’s the station?", "How do I get to the airport"],
    lodging: ["Do you have a room"],
    price: ["How much?", "How much is this?"],
    ordering: ["Can I see the menu"],
    time: ["What time do you close?"],
    none: ["Hello", "Where are you from?", "I want to go to Taipei", "How much time do we have", "It takes ten minutes", "Nice to meet you"]
  },
  ko: {
    emergency: ["지갑을 잃어버렸어요"], medical: ["머리가 아파요"], diet: ["땅콩 들어 있어요?"], transit: ["왕복 티켓 주세요"],
    directions: ["화장실이 어디예요?", "역에 어떻게 가요"], lodging: ["체크인하고 싶어요"], price: ["이거 얼마예요?"], ordering: ["주문할게요"], time: ["몇 시에 열어요?"],
    none: ["안녕하세요", "아파트에 살아요", "가방을 샀어요", "얼마나 걸려요"]
  },
  ja: {
    emergency: ["財布を盗まれました"], medical: ["お腹が痛いです"], diet: ["ピーナッツは入っていますか"], transit: ["京都までの切符をください"],
    directions: ["駅はどこですか", "ホテルはどこですか"], lodging: ["部屋は空いていますか"], price: ["これはいくらですか"], ordering: ["注文お願いします"], time: ["何時に閉まりますか"],
    none: ["こんにちは", "いつもありがとう", "何時間かかりますか", "ドーナッツが好きです"]
  },
  id: {
    emergency: ["Paspor saya hilang"], medical: ["Saya sakit perut"], diet: ["Apakah ini mengandung kacang?"], transit: ["Saya mau beli tiket"],
    directions: ["Rumah sakit di mana?", "Kamar mandi di mana?"], lodging: ["Ada kamar kosong?"], price: ["Harganya berapa?", "Berapa?"], ordering: ["Saya mau pesan"], time: ["Jam berapa tutup?"],
    none: ["Selamat pagi", "Terima kasih", "Saya dari Taiwan"]
  },
  vi: {
    emergency: ["Tôi bị mất ví"], medical: ["Tôi bị đau bụng"], diet: ["Tôi bị dị ứng tôm"], transit: ["Tôi muốn mua vé"],
    directions: ["Nhà ga ở đâu?", "Khách sạn ở đâu?"], lodging: ["Tôi muốn đặt phòng"], price: ["Cái này bao nhiêu tiền?"], ordering: ["Cho tôi xem thực đơn"], time: ["Mấy giờ đóng cửa?"],
    none: ["Xin chào", "Cảm ơn bạn", "Tôi là người Đài Loan"]
  },
  th: {
    emergency: ["ช่วยด้วย"], medical: ["ฉันปวดท้อง"], diet: ["ฉันแพ้กุ้ง"], transit: ["ขอซื้อตั๋วสองใบ"],
    directions: ["ห้องน้ำอยู่ที่ไหน", "โรงพยาบาลอยู่ที่ไหน"], lodging: ["มีห้องว่างไหม"], price: ["อันนี้เท่าไหร่", "เท่าไหร่คะ"], ordering: ["ขอเมนูหน่อย"], time: ["ปิดกี่โมง"],
    none: ["สวัสดีครับ", "ขอบคุณ", "ใช้เวลานานเท่าไหร่"]
  },
  fr: {
    emergency: ["On m’a volé mon sac", "J'ai perdu mon passeport"], medical: ["J'ai mal au ventre"], diet: ["Je suis allergique aux noix"], transit: ["Un aller-retour pour Lyon"],
    directions: ["Où est la gare ?", "ou est la gare"], lodging: ["Avez-vous une chambre ?"], price: ["C’est combien ?", "Combien ça coûte"], ordering: ["Je voudrais commander"], time: ["À quelle heure fermez-vous ?"],
    none: ["Bonjour", "Merci beaucoup", "Thé ou café", "Combien de temps faut-il"]
  },
  es: {
    emergency: ["Me han robado el bolso"], medical: ["Me duele la cabeza"], diet: ["Soy alérgica al marisco"], transit: ["Un billete para Sevilla"],
    directions: ["¿Dónde está la estación?", "donde esta el hotel"], lodging: ["¿Tiene una habitación libre?"], price: ["¿Cuánto cuesta?", "¿Cuánto?"], ordering: ["¿Me trae el menú?"], time: ["¿A qué hora cierran?"],
    none: ["Hola", "Muchas gracias", "Soy de Taiwán", "¿Cuánto tiempo tarda?"]
  }
};

for (const [lang, groups] of Object.entries(CASES)) {
  for (const [topic, sentences] of Object.entries(groups)) {
    test(`${lang} ${topic}`, () => {
      for (const sentence of sentences) {
        assert.equal(detectTopic(sentence, lang), topic === "none" ? null : topic, sentence);
      }
    });
  }
}

test("每種語言的情境與句子都齊全", () => {
  assert.deepEqual(Object.keys(KEYWORDS).sort(), Object.keys(PHRASES).sort());
  for (const lang of Object.keys(PHRASES)) {
    assert.deepEqual(Object.keys(KEYWORDS[lang]), ORDER, lang);
    assert.deepEqual(Object.keys(PHRASES[lang]), ORDER, lang);
    for (const topic of ORDER) assert.equal(new Set(PHRASES[lang][topic]).size, 4, `${lang} ${topic}`);
  }
});

test("沒有符合、空字串或未知語言時不提示", () => {
  assert.deepEqual(suggestHints("你好", "zh-TW"), []);
  assert.deepEqual(suggestHints("", "en"), []);
  assert.deepEqual(suggestHints("hello", "xx"), []);
});
