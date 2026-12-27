# Siber Olay Müdahale Simülatörü

[English](README.md)

**[Oyunu tarayıcıda oyna](https://yagozdemir.github.io/siber-olay-simulatoru/)**

![Gece nöbeti](docs/video-kapak.png)

[48 saniyelik tanıtım videosu](docs/tanitim.mp4)

Tarayıcıda oynanan bir eğitim oyunu. Nöbetçi güvenlik operatörüsün: uyarıyı ve kayıtları okuyup süre dolmadan **izole et**, **engelle** ya da **yok say** kararını veriyorsun.

## Neler var
- 3 senaryo: kimlik avı e-postası, şüpheli giriş denemesi, zararlı yazılım belirtisi
- Üç zorluk: kolay (5 uyarı, 45 sn), orta (7 uyarı, 30 sn), zor (9 uyarı, 18 sn); bir kısmı bilerek zararsız
- Ağ haritası ve yayılma göstergesi: yanlışlar saldırıyı büyütür
- Zincirleme olaylar: kaçan tehdit yeni bir uyarı olarak geri döner
- Süre ve puan; senaryo ve seviye başına en iyi skor tarayıcıda saklanır
- Karardan önce inceleme: adresi sorgula, kullanıcıya sor, geçmişe bak (her biri 5 sn yer)
- İpuçları tek başına cevabı vermez; zararsız uyarıların sırası her turda değişir; ilk oyunda kısa yönlendirme
- Tehdit uyarılarında MITRE ATT&CK teknik numarası; rapor tek sayfalık HTML olarak indirilebilir
- Türkçe ve İngilizce; kısa uyarı sesleri (kapatılabilir)
- Sonda her kararın doğrusunu ve nedenini gösteren olay raporu
- Klavyeyle oynanır (1, 2, 3; inceleme Q, W, E); telefonda da çalışacak şekilde düzenlendi

## Çalıştırma
`index.html` dosyasını tarayıcıda aç. Kurulum ya da derleme yok.

Testler (Node.js gerekir):

```
node --test
```

## Yapı
| Dosya | Görevi |
| --- | --- |
| `engine.js` | Puan, süre ve rapor mantığı |
| `scenarios.js` | Senaryolar ve açıklamaları |
| `extras.js` | İnceleme ipuçları, MITRE numaraları, İngilizce metinler |
| `report.js` | İndirilebilir rapor |
| `i18n.js`, `sound.js` | Arayüz metinleri, sesler |
| `app.js` | Ekran ve etkileşim |
| `style.css` | Görünüm |

## Sınırlar
Tüm veriler kurgudur; gerçek saldırı kodu ya da kurum verisi yoktur. Senaryolar bir güvenlik uzmanı tarafından incelenmedi.

## Nasıl yapıldı
Yapay zekâ araçlarıyla birlikte geliştirildi (Claude: mantık ve senaryolar, Codex: görsel tasarım).
