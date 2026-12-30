// Fale zombie: nagrania z kaset i misje poboczne. Kasety układają się w historię jednej nocy w pięciu miejscach.
export const TAPES={
  zmiasto:[
    ['Dyżur w markecie','„Klient stał przy lodówkach od rana. Kiedy podeszłam, odwrócił głowę, ale reszta ciała została tyłem. Zamknęłam kasę i uciekłam przez magazyn.”'],
    ['Ostatni skład','„Maszynista zgłosił pasażerów na torach. Mówił, że idą równo, w rytm kół. Potem słyszałem już tylko ten rytm.”'],
    ['Sąsiad z parteru','„Pukał całą noc. Zawsze trzy razy. Rano drzwi były otwarte, a pukanie dochodziło ze środka.”'],
    ['Karetka numer osiem','„Wieźliśmy jednego, a na miejscu było ich czterech. Kierowca twierdzi, że nigdzie się nie zatrzymał.”'],
    ['Do kogoś, kto to znajdzie','„Dźwięk ich przyciąga, światło ich złości, a cisza ich budzi. Hałasuj mądrze i nie siedź w jednym miejscu.”']],
  zbaza:[
    ['Rozkaz numer trzy','„Bramy zamknąć od zewnątrz. Personelu medycznego nie informować. Podpisu nie czytać na głos.”'],
    ['Wartownik','„Na radarze coś idzie od północy. Bardzo wolno i bardzo dużo. Oficer kazał mi wyłączyć ekran.”'],
    ['Próbka dziewięć','„Reaguje na głos dowódcy. Tylko na jego głos. Podnosi rękę, jakby salutowała.”'],
    ['Kuchnia polowa','„Wydałem sto dwadzieścia porcji. W koszarach było osiemdziesięciu ludzi. Nikt nie narzekał.”'],
    ['Pułkownik do żony','„Nie przyjeżdżaj po mnie. Jeśli zadzwonię i poproszę, żebyś otworzyła bramę, to nie będę ja.”']],
  zszpital:[
    ['Nocna zmiana','„Siostra Klara robi obchód co godzinę. Pochowaliśmy ją we wtorek. Kroplówki są zmienione na czas.”'],
    ['Sala numer sześć','„Pacjent prosi o wodę, ale monitor pokazuje prostą linię. Dałam mu tę wodę. Uśmiechnął się i podziękował.”'],
    ['Blok operacyjny','„Zszyliśmy go i wyszedł o własnych siłach. Dopiero potem zobaczyłem, co zostało na stole.”'],
    ['Dziecięcy','„Dzieci mówią, że pod łóżkami ktoś śpiewa. Sprawdziłem. Pod łóżkami jest podłoga, a pod podłogą śpiewa.”'],
    ['Ordynator','„To nie jest choroba, bo nikt nie zdrowieje i nikt nie umiera. Oni po prostu nie kończą dyżuru.”']],
  zoboz:[
    ['Drugi dzień kolonii','„Policzyliśmy dzieci przy ognisku. Było o jedno za dużo. Policzyliśmy jeszcze raz i znowu.”'],
    ['Leśniczy','„Drzewa stoją dziś bliżej chaty niż wczoraj. Zmierzyłem krokami. Jutro nie będę mierzył.”'],
    ['Kucharka','„Coś wyjada resztki zza stołówki, ale zostawia kości ułożone w równe rządki. Od najmniejszej do największej.”'],
    ['Wieża obserwacyjna','„Widzę latarkę na skraju lasu. Mruga do mnie. Odpowiedziałem i teraz mrugają wszystkie.”'],
    ['List bez adresu','„Jeśli usłyszysz wilka, stój. Jeśli wilk ucichnie, biegnij. On milknie, dopiero gdy już wybrał.”']],
  zreaktor:[
    ['Zmiana C','„Wskaźnik stoi na zerze od godziny, a mnie pieką ręce. Kierownik mówi, że zero to dobra wiadomość.”'],
    ['Tunel kablowy','„Ktoś chodzi po kablach w kapciach. Technik poszedł sprawdzić i wrócił w kapciach. Nie miał kapci.”'],
    ['Hala turbin','„Turbina kręci się bez pary. Przyłożyłem ucho do obudowy. W środku ktoś liczy obroty na głos.”'],
    ['Brygadzista','„Chłopaki, którzy zeszli gasić, dalej pracują. Widać ich przez szybę. Świecą na tyle, że nie trzeba lamp.”'],
    ['Ostatni wpis','„Pięć miejsc, jedna noc i ten sam dźwięk na każdej taśmie. Puść je razem, a usłyszysz, co mówi.”']]};
// kroki: item = zbierz, zone = stój w kręgu, carry = zanieś, nest = zestrzel, near = zabijaj w kręgu, target = zabij naznaczonego
export const SIDE={
  zmiasto:{t:'Nocny dyspozytor',d:'Ktoś jeszcze nadaje. Pomóż mu złapać łączność',done:'Dyspozytor znowu nadaje',s:[
    {k:'item',m:'bezpiecznik',n:3,t:'Zbierz trzy części nadajnika',h:'Weź część',say:'„Słyszę Cię! Teraz stań w kręgu i nie ruszaj się, muszę złapać Twój sygnał.”'},
    {k:'zone',n:35,t:'Trzymaj krąg, aż dyspozytor złapie sygnał',say:'„Mam Cię. W okolicy jest akumulator. Przenieś go do anteny.”'},
    {k:'carry',m:'w_mag',t:'Zabierz akumulator i zanieś go do anteny',h:'Weź akumulator',t2:'Zanieś akumulator do kręgu',t3:'Osłaniaj kolegę z akumulatorem',say:'„Działa! Tylko że ktoś jeszcze to usłyszał. Idzie do Ciebie.”'},
    {k:'target',b:'czo',hp:3.4,t:'Zabij Konduktora, zanim dojdzie do anteny'}]},
  zbaza:{t:'Zaginiony patrol',d:'Pięciu ludzi nie wróciło z obchodu. Zostały po nich identyfikatory',done:'Patrol wrócił do domu',s:[
    {k:'item',m:'karta',n:5,t:'Znajdź pięć identyfikatorów patrolu',h:'Weź identyfikator',say:'„Wszyscy zginęli w tym samym miejscu. Coś tam gniazduje.”'},
    {k:'nest',n:6,t:'Zniszcz gniazda, przy których zginął patrol',say:'„Teraz przyjdą po Ciebie. Wybierz miejsce i zatrzymaj ich.”'},
    {k:'near',n:18,t:'Zabij osiemnaście zombie w kręgu',say:'„Został ten, który ich prowadził.”'},
    {k:'target',b:'pan',hp:4.5,t:'Zabij sierżanta'}]},
  zszpital:{t:'Ostatni oddech',d:'W szpitalu powstała surowica. Złóż ją, zanim się zepsuje',done:'Surowica bezpieczna',s:[
    {k:'item',m:'fiolka',n:4,t:'Znajdź cztery składniki surowicy',h:'Weź składnik',say:'„Składniki trzeba zmieszać w cieple. Rozgrzej to miejsce.”'},
    {k:'near',n:15,t:'Zabij piętnaście zombie w kręgu',say:'„Gotowe. Zanieś surowicę do chłodziarki, zanim straci moc.”'},
    {k:'carry',m:'fiolka',sc:2.6,t:'Weź surowicę i zanieś ją do chłodziarki',h:'Weź surowicę',t2:'Zanieś surowicę do kręgu',t3:'Osłaniaj kolegę z surowicą',say:'„Chłodziarka potrzebuje chwili. Nie wpuść tam nikogo.”'},
    {k:'zone',n:40,t:'Broń chłodziarki, stojąc w kręgu'}]},
  zoboz:{t:'Zgubiona kolonia',d:'Dzieci zostawiły w lesie wiadomości. Sprawdź, dokąd poszły',done:'Kolonia odnaleziona',s:[
    {k:'item',m:'dokument',n:5,t:'Znajdź pięć listów z kolonii',h:'Weź list',say:'„Poszli za światłem. To światło nie było latarką.”'},
    {k:'nest',n:6,t:'Zgaś świecące gniazda w obozie',say:'„Rozpal ognisko i pilnuj go. Wrócą, kiedy je zobaczą.”'},
    {k:'zone',n:40,t:'Pilnuj ogniska, stojąc w kręgu',say:'„Ktoś przyszedł do ognia. Jest o wiele za duży na dziecko.”'},
    {k:'target',b:'czo',hp:3.8,t:'Zabij Wychowawcę'}]},
  zreaktor:{t:'Zapasowe chłodzenie',d:'Pompy stanęły. Zostało mało czasu, zanim zrobi się gorąco',done:'Chłodzenie działa',s:[
    {k:'nest',n:6,t:'Oczyść wloty pomp z gniazd',say:'„Pompy są drożne. Brakuje im wirnika.”'},
    {k:'carry',m:'rdzen',sc:2,t:'Weź wirnik i zanieś go do pompy',h:'Weź wirnik',t2:'Zanieś wirnik do kręgu',t3:'Osłaniaj kolegę z wirnikiem',say:'„Pompa rusza powoli. Trzymaj ich z daleka od niej.”'},
    {k:'zone',n:40,t:'Broń pompy, stojąc w kręgu',say:'„Woda płynie. Obudziła tego, który spał w rurach.”'},
    {k:'target',b:'pan',hp:5,t:'Zabij Hydraulika'}]}};
