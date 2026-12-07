# Kampung Cup Soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kikaymalla93-bot/best-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kikaymalla93-bot/best-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Sepak bola 7 lawan 7 di lapangan kampung berpagar: kamu kapten
**Kampung Biru** menyerang ke kanan melawan **Kampung Merah**.
Lapangan bergaris lengkap dengan dua gawang berjaring, papan skor,
jam pertandingan 90 menit (selesai dalam 2 menit nyata), sepak
pojok, tendangan gawang, tiang gawang, dan layar full time.

## Cara main

- **WASD / tombol panah** - lari (cincin kuning = pemainmu)
- **Shift** - sprint
- **Space / X** - tembak ke gawang (atau tekel saat bertahan)
- **Z / C** - oper ke rekan terbaik
- **Klik mouse** - oper ke titik itu; **klik kanan** - tembak ke titik itu
- **Q / Tab** - ganti pemain yang dikendalikan
- **P** jeda, **M** suara, **R** mulai ulang, **Enter** mulai

Rekan setim menjaga bentuk formasi yang bergeser mengikuti bola;
lawan menekan pembawa bola, mengoper, menggiring, dan menembak.
Kiper kedua tim menjaga gawangnya dan menendang bola ke depan.

## Menjalankan

Game ini file statis murni di `game/` tanpa build step dan tanpa
jaringan. Sajikan folder `game/` dengan server statis apa pun lalu
buka `index.html` di browser desktop, misalnya:

```sh
node serve.ts
```

`main.ts` adalah program penyerahan untuk make.fun: ia menyalin
`game/` dan `screenshots/` ke direktori output dan menulis
`dossier.json` dengan pustaka kit di `vendor/makefun-game.ts`.

## Lisensi

MIT - lihat `LICENSE`.
