# Siber Olay Müdahale Simülatörü

Tarayıcıda oynanan bir eğitim oyunu. Nöbetçi güvenlik operatörüsün: uyarıyı ve kayıtları okuyup süre dolmadan **izole et**, **engelle** ya da **yok say** kararını veriyorsun.

## Neler var
- 3 senaryo: kimlik avı e-postası, şüpheli giriş denemesi, zararlı yazılım belirtisi
- Üç zorluk: kolay (5 uyarı, 45 sn), orta (7 uyarı, 30 sn), zor (9 uyarı, 18 sn); bir kısmı bilerek zararsız
- Ağ haritası ve yayılma göstergesi: yanlışlar saldırıyı büyütür
- Zincirleme olaylar: kaçan tehdit yeni bir uyarı olarak geri döner
- Süre ve puan
- Sonda her kararın doğrusunu ve nedenini gösteren olay raporu
- Klavyeyle oynanır (1, 2, 3); telefonda da çalışacak şekilde düzenlendi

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
| `app.js` | Ekran ve etkileşim |
| `style.css` | Görünüm |

## Sınırlar
Tüm veriler kurgudur; gerçek saldırı kodu ya da kurum verisi yoktur. Senaryolar bir güvenlik uzmanı tarafından incelenmedi.

## Nasıl yapıldı
Yapay zekâ araçlarıyla birlikte geliştirildi (Claude: mantık ve senaryolar, Codex: görsel tasarım).
