# Siber Olay Müdahale Simülatörü: kısa tasarım

## Amaç
İş başvurusunda gösterilecek, tarayıcıda oynanan bir eğitim oyunu. Oyuncu ağ güvenliği operatörüdür; sahte uyarı ve loglara bakıp süre baskısıyla karar verir.

## İlk sürüm
- 3 senaryo: kimlik avı e-postası, şüpheli giriş denemesi, bir cihazda zararlı yazılım belirtisi.
- Üç zorluk: kolay 5 uyarı (45 sn), orta 7 (30 sn), zor 9 (18 sn); bazı uyarılar zararsızdır (doğru cevap "yok say").
- Her uyarıda üç karar: izole et, engelle, yok say.
- Puan: doğru karar (100 + kalan saniye) x çarpan (1, 1,5, 2); yanlış -50; süre dolarsa 0.
- Yayılma: yanlış +20, kaçan tehdit +25, gereksiz müdahale +10; 100 olunca vardiya biter.
- Zincirleme olay: kaçan tehdit bir uyarı sonra devam olayı doğurur (yer başına bir kez).
- Sonda rapor: her uyarıda ne seçildiği, doğrusu ve nedeni.

## Yaklaşımlar
1. **Düz HTML/CSS/JS, derleme yok (seçilen).** Tek tıkla açılır, ücretsiz barınır; az dosya.
2. React + Vite. İleride büyürse rahat; bu boyutta fazladan kurulum.
3. Sunuculu sürüm (skor tablosu). İlk sürümün hedefine katkısı yok.

## Sınırlar
Gerçek saldırı kodu ve gerçek kurum verisi yok. Alan adları `.example`, IP'ler belgeleme aralığından.

## Sonraya kalan
Canlı demo, 1-2 sayfalık proje özeti, 60 saniyelik video, README'nin son hali.
