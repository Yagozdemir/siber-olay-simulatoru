// Tamamı kurgu. Alan adları .example, dış IP'ler belgeleme aralığından (203.0.113.x, 198.51.100.x).
// Kurallar: isolate = cihazı/hesabı ağdan ayır, block = kaynağı (adres, alan adı) engelle, ignore = zararsız.
(function (root) {
  const scenarios = [
    {
      id: 'phishing',
      title: 'Kimlik avı e-postası',
      brief: 'Muhasebeye "ödenmemiş fatura" konulu e-postalar düşmeye başladı.',
      alerts: [
        { title: 'Benzer alan adından toplu e-posta', source: 'E-posta geçidi', answer: 'block',
          logs: ['09:02 from=fatura@sirket-odeme.example to=12 alıcı', '09:02 SPF=fail DKIM=yok', '09:02 ek="fatura.zip"'],
          why: 'Gönderen sahte; henüz kimse açmadı. Alan adını engellemek yeni kopyaları durdurur.' },
        { title: 'Aylık bülten uyarı verdi', source: 'E-posta geçidi', answer: 'ignore',
          logs: ['09:05 from=bulten@sirket.example to=tüm çalışanlar', '09:05 SPF=pass DKIM=pass', '09:05 ek=yok, bağlantı=intranet.sirket.example'],
          why: 'Kendi alan adımız, imzalar geçerli, bağlantı iç ağa gidiyor.' },
        { title: 'Kullanıcı sahte giriş sayfasına gitti', source: 'Web proxy', answer: 'block',
          logs: ['09:11 MUH-PC-03 GET http://sirket-giris.example/login', '09:11 form gönderimi yok'],
          why: 'Parola girilmemiş. Sahte sayfayı engellemek yeterli ve herkesi korur.' },
        { title: 'Ek açıldı, ardından komut satırı çalıştı', source: 'Uç nokta koruması', answer: 'isolate',
          logs: ['09:14 MUH-PC-07 fatura.zip > fatura.pdf.js açıldı', '09:14 wscript.exe > powershell.exe (gizli pencere)', '09:15 dış bağlantı 203.0.113.45:443'],
          why: 'Cihazda kod çalışıyor. Yayılmadan önce ağdan ayrılmalı.' },
        { title: 'Ele geçen hesaptan iç e-posta gönderimi', source: 'E-posta sunucusu', answer: 'isolate',
          logs: ['09:21 gönderen=a.personel@sirket.example', '09:21 3 dakikada 140 e-posta', '09:21 oturum IP=198.51.100.23'],
          why: 'Hesap başkasının elinde. Hesabı ayırmak (oturumları kapatmak) gerekir; alıcıyı engellemek yetmez.' },
      ],
    },
    {
      id: 'login',
      title: 'Şüpheli giriş denemesi',
      brief: 'Gece 03.00 sularında VPN kapısında giriş hataları artıyor.',
      alerts: [
        { title: 'Tek IP’den yüzlerce hatalı parola', source: 'VPN', answer: 'block',
          logs: ['02:58 src=203.0.113.9 user=admin FAIL', '02:58 src=203.0.113.9 user=root FAIL', '02:59 5 dakikada 412 deneme, başarılı=0'],
          why: 'Kaba kuvvet saldırısı, henüz içeri giren yok. Kaynak IP engellenir.' },
        { title: 'Çalışan parolasını iki kez yanlış yazdı', source: 'VPN', answer: 'ignore',
          logs: ['08:01 src=ofis user=b.personel FAIL', '08:01 src=ofis user=b.personel FAIL', '08:02 src=ofis user=b.personel OK + MFA'],
          why: 'Bilinen yerden, iki hata sonrası doğrulamayla giriş. Olağan.' },
        { title: 'Farklı hesaplara tek parola denemesi', source: 'Kimlik sunucusu', answer: 'block',
          logs: ['03:10 src=198.51.100.77 38 farklı kullanıcı', '03:10 her hesaba 1 deneme, hepsi FAIL'],
          why: 'Parola püskürtme: hesap kilidine takılmamak için az deneme. Kaynak engellenir.' },
        { title: 'İmkânsız seyahat', source: 'Kimlik sunucusu', answer: 'isolate',
          logs: ['03:14 c.personel OK konum=İstanbul', '03:26 c.personel OK konum=yurt dışı, src=198.51.100.77', '03:26 MFA isteği onaylandı (5. denemede)'],
          why: '12 dakikada iki ülke ve ısrarla gönderilen onay isteği: hesap ele geçmiş, oturumları kapatılmalı.' },
        { title: 'Yeni hesap yönetici yapıldı', source: 'Kimlik sunucusu', answer: 'isolate',
          logs: ['03:31 yapan=c.personel yeni kullanıcı=svc_backup2', '03:31 svc_backup2 > Domain Admins', '03:32 değişiklik kaydı/talep yok'],
          why: 'Saldırgan kalıcılık kuruyor. Hesap hemen devre dışı bırakılmalı.' },
      ],
    },
    {
      id: 'malware',
      title: 'Cihazda zararlı yazılım belirtisi',
      brief: 'Depo bilgisayarlarından biri yavaşladı, fanı durmuyor.',
      alerts: [
        { title: 'Gece yedeklemesi yüksek disk kullanımı', source: 'Sunucu izleme', answer: 'ignore',
          logs: ['01:00 görev=GeceYedegi basladi', '01:00 işlem=yedek.exe imza=geçerli', '01:40 görev tamamlandı'],
          why: 'Zamanlanmış, imzalı ve her gece aynı saatte çalışan görev.' },
        { title: 'Bilinmeyen işlem işlemciyi dolduruyor', source: 'Uç nokta koruması', answer: 'isolate',
          logs: ['10:12 DEPO-PC-02 svch0st.exe CPU %96', '10:12 yol=C:\\Users\\Public\\ imza=yok', '10:12 bağlantı=havuz.maden.example:3333'],
          why: 'Sistem işlemini taklit eden kripto madencisi. Cihaz ağdan ayrılıp temizlenmeli.' },
        { title: 'Komuta sunucusuna düzenli istek', source: 'DNS', answer: 'block',
          logs: ['10:20 sorgu=x7f3.kontrol.example her 60 sn', '10:20 3 farklı cihaz', '10:20 yanıt=203.0.113.200'],
          why: 'Birden çok cihaz aynı komuta adresini arıyor. Alan adını engellemek hepsinin bağını keser.' },
        { title: 'Dosya uzantıları hızla değişiyor', source: 'Dosya sunucusu', answer: 'isolate',
          logs: ['10:27 kaynak=DEPO-PC-02', '10:27 1 dakikada 800 dosya > .kilitli', '10:27 OKU_BENI.txt oluşturuldu'],
          why: 'Fidye yazılımı. Her saniye yeni dosya gider; cihaz hemen ayrılmalı.' },
        { title: 'Güncelleme sunucusundan büyük indirme', source: 'Güvenlik duvarı', answer: 'ignore',
          logs: ['11:00 hedef=update.sirket.example (iç)', '11:00 42 cihaz, imzalı paket', '11:00 planlı bakım penceresi'],
          why: 'Planlı güncelleme: iç sunucu, imzalı paket, bakım saati.' },
      ],
    },
  ];

  if (typeof module !== 'undefined') module.exports = scenarios;
  else root.Scenarios = scenarios;
})(this);
