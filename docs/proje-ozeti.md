# Siber Olay Müdahale Simülatörü: proje özeti

## Problem
Bir güvenlik uyarısı geldiğinde doğru tepkiyi seçmek, tanımları ezberlemekle öğrenilmiyor. Yeni başlayan biri için zor olan, birkaç satır kayda bakıp kısa sürede karar vermek: bu gerçek bir olay mı, neyi kesmek gerekiyor?

## Hedef kullanıcı
IT ve siber güvenliğe yeni başlayanlar, stajyerler ve temel farkındalık eğitimi almak isteyen ekipler.

## Çözüm
Kurulum istemeyen, birkaç dakikada biten bir tarayıcı oyunu. Oyuncu her uyarıda 40 saniye içinde üç karardan birini verir. Sonda neyi neden doğru ya da yanlış yaptığını okur.

## Öne çıkanlar
- Her uyarı tehdit değil: gereksiz müdahale de puan kaybettirir.
- "Engellemek" ile "izole etmek" arasındaki fark senaryolarla çalışılır: kaynağı kesmek mi, ele geçmiş cihazı ya da hesabı ayırmak mı?
- Geri bildirim her karar için gerekçeli.
- Sunucu ve hesap gerektirmez.

## Teknik
Düz HTML, CSS ve JavaScript. Oyun mantığı ekrandan ayrı tutuldu ve Node'un test aracıyla sınanıyor.

## Bilinen eksikler
Senaryolar az, bir uzman incelemesinden geçmedi ve gerçek kullanıcılarla denenmedi.

## Sıradaki adımlar
Daha fazla senaryo, uzman geri bildirimi, zorluk seviyeleri.
