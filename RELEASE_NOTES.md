# 1.26.4

- Denkende Modelle (z. B. DeepSeek „high“ oder Qwen): Wenn ein Modell seine ganze Antwortlänge zum Nachdenken verbraucht, fragt Splitterwelten jetzt automatisch noch einmal mit viermal so viel Platz nach (mindestens 8000 Tokens), statt mit einer Fehlermeldung abzubrechen.
- Klappt auch das nicht, nennt die Meldung jetzt das betroffene Modell und rät zu einer Variante mit weniger Nachdenken.
