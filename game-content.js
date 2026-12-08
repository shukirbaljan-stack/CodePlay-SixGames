
const languageGames={
 python:{terms:[
  ['PRINT','Мәтінді немесе санды экранға шығаратын функция.','print("Сәлем")'],
  ['INPUT','Пайдаланушыдан мәтін алатын функция.','name = input()'],
  ['WHILE','Шарт орындалып тұрғанда қайталайтын цикл.','while x < 3:'],
  ['ELSE','if шарты жалған болса орындалатын бөлік.','else:'],
  ['LIST','Бірнеше мәнді ретімен сақтайтын тізім түрі.','items = [1, 2, 3]'],
  ['RANGE','for цикліне сандар тізбегін беретін функция.','range(3) → 0, 1, 2'],
  ['RETURN','Функциядан нәтижені қайтаратын сөз.','return x'],
  ['TRUE','Ақиқатты білдіретін логикалық мән.','ready = True'],
 ]},
 js:{terms:[
  ['CONST','Қайта мән беруге болмайтын айнымалыны жариялайтын сөз.','const size = 3;'],
  ['LET','Кейін мәнін өзгертуге болатын айнымалыны жариялайтын сөз.','let score = 0;'],
  ['ARRAY','Бірнеше мәнді бір реттелген тізімде сақтайтын құрылым.','[1, 2, 3]'],
  ['PUSH','Массивтің соңына жаңа элемент қосатын әдіс.','items.push(4);'],
  ['RETURN','Функциядан нәтижені қайтаратын сөз.','return total;'],
  ['WHILE','Шарт ақиқат кезінде жұмыс істейтін цикл.','while (x < 3) { ... }'],
  ['LENGTH','Массивтегі элемент санын көрсететін қасиет.','items.length'],
  ['CONSOLE','log() арқылы хабарлама шығаратын құрал.','console.log("Сәлем");'],
 ]},
 sql:{terms:[
  ['SELECT','Кестеден дерек оқитын SQL командасы.','SELECT name FROM users;'],
  ['WHERE','Жолдарды шарт бойынша сүзетін сөз.','WHERE score > 0'],
  ['TABLE','Жолдар мен бағандардан тұратын дерек құрылымы.','CREATE TABLE scores (...)'],
  ['JOIN','Байланысты кестелерді біріктіретін сөз.','users JOIN scores ON users.id = scores.user_id'],
  ['COUNT','Жолдар санын есептейтін функция.','SELECT COUNT(*) FROM users;'],
  ['ORDER','ORDER BY тіркесінде жолдарды реттеуді бастайтын сөз.','ORDER BY score'],
  ['INSERT','Кестеге жаңа жол қосатын команда.','INSERT INTO scores VALUES (10);'],
  ['UPDATE','Кестедегі бар жолды өзгертетін команда.','UPDATE scores SET score = 20;'],
 ]},
 cpp:{terms:[
  ['COUT','Санды немесе мәтінді консольге шығаратын ағын.','std::cout << 5;'],
  ['CIN','Пернетақтадан мән оқитын ағын.','std::cin >> x;'],
  ['INT','Бүтін сан түрі.','int score = 2;'],
  ['WHILE','Шарт ақиқат кезінде қайталайтын цикл.','while (score < 5) { ... }'],
  ['RETURN','Функция нәтижесін қайтаратын сөз.','return score;'],
  ['STRING','Мәтін сақтайтын стандартты түр.','std::string name = "Aru";'],
  ['BOOL','true немесе false сақтайтын түр.','bool ready = true;'],
  ['VECTOR','Өлшемі өзгеретін тізімді сақтайтын стандартты контейнер.','std::vector<int> items;'],
 ]},
 java:{terms:[
  ['CLASS','Жаңа классты жариялайтын сөз.','class Player { }'],
  ['MAIN','Java бағдарламасы басталатын әдіс атауы.','public static void main(String[] args)'],
  ['PRINTLN','Мәнді консольге шығарып, жаңа жол ашатын әдіс.','System.out.println("Сәлем");'],
  ['STRING','Мәтін сақтайтын түр.','String name = "Aru";'],
  ['RETURN','Әдістен мәнді қайтаратын сөз.','return score;'],
  ['WHILE','Шарт ақиқат кезінде қайталайтын цикл.','while (score < 5) { ... }'],
  ['BOOLEAN','true немесе false сақтайтын түр.','boolean ready = true;'],
  ['LENGTH','Массивтегі элементтер санын көрсететін қасиет.','items.length'],
 ]},
};
const gameChoices=[
 ['cards','Код карталары','Картамен жүр, жеңіл сұраққа жауап бер және қарсыласыңмен ойна.','♠','felt'],
 ['cross','Кроссворд','Таңдаған тіліңнің терминдерін қиылысқан торға жаз.','▦','violet'],
 ['search','Филворд','Әріптер торында жасырылған бағдарламалау сөздерін тап.','▤','sun'],
 ['factory','Сигнал фабрикасы','Бір жолды түзетіп, конвейердегі сандарды өзгерт.','⚙','copper'],
 ['bug','Қате жөндеу','Қатенің себебін тауып, кодтың дұрыс нұсқасын таңда.','⌘','repair'],
 ['memory','Memory Match','Термин мен анықтамасын жұптастыр · 8, 12 немесе 16 жұп.','◆','memory'],
];
const factoryTasks={
 python:[['Әр санды экранға шығарар алдында оған 1 қос.','def process(x):\n    return EXPR\n\nprint(process(2))'],['Әр санның екі есесін қайтар.','def process(x):\n    return EXPR'],['Әр саннан 2-ні азайт.','def process(x):\n    return EXPR']],
 js:[['Әр санға 1 қосып, нәтижені консольге шығар.','const process = x => EXPR;\nconsole.log(process(2));'],['Әр санды 2-ге көбейтетін функция жаз.','const process = x => EXPR;'],['Әр саннан 2-ні азайт.','const process = x => EXPR;']],
 sql:[['Кестедегі x мәнінің әрқайсысына 1 қос.','SELECT EXPR AS result\nFROM belt;'],['Әр жолдағы x мәнін 2-ге көбейт.','SELECT EXPR AS result\nFROM belt;'],['Әр жолдағы x мәнінен 2-ні азайт.','SELECT EXPR AS result\nFROM belt;']],
 cpp:[['Функцияға берілген x санына 1 қос.','int process(int x) {\n    return EXPR;\n}'],['Әр санды 2-ге көбейт.','int process(int x) {\n    return EXPR;\n}'],['Әр саннан 2-ні азайт.','int process(int x) {\n    return EXPR;\n}']],
 java:[['Әдіс параметрі x-ке 1 қос.','static int process(int x) {\n    return EXPR;\n}'],['Әр санның екі есесін қайтар.','static int process(int x) {\n    return EXPR;\n}'],['Әр саннан 2-ні азайт.','static int process(int x) {\n    return EXPR;\n}']],
};
const factoryRounds=[
 {inputs:[2,5,8],answer:'x + 1',goal:x=>x+1,starter:'x + 0',hint:'x — конвейердегі сан. 1 қосу үшін x + 1 деп жаз.'},
 {inputs:[1,4,7],answer:'x * 2',goal:x=>x*2,starter:'x * 1',hint:'Көбейту белгісі — *. x * 2 деп жаз.'},
 {inputs:[5,9,12],answer:'x - 2',goal:x=>x-2,starter:'x - 0',hint:'Азайту белгісі — -. x - 2 деп жаз.'},
];


const memoryTerms={
 python:[
  ['LEN','Ұзындықты есептеу'],['DEF','Функцияны жариялау'],['INT','Бүтін санға айналдыру'],
  ['STR','Мәтінге айналдыру'],['APPEND','Тізім соңына қосу'],['POP','Элементті алып тастап, мәнін қайтару'],
  ['DICT','Кілт пен мән жұптарын сақтау'],['BREAK','Циклді тоқтату'],
 ],
 js:[
  ['MAP','Әр элементті түрлендіріп, жаңа массив жасау'],['FILTER','Шартқа сай элементтерді қалдыру'],
  ['POP','Массивтің соңғы элементін алып тастау'],['DOCUMENT','Беттің DOM құжатына қатынау'],
  ['FETCH','Желіге сұрау жіберу'],['NUMBER','Сан түріне айналдыру'],
  ['OBJECT','Қасиеттері бар мән түрі'],['QUERYSELECTOR','CSS селекторымен бірінші элементті табу'],
 ],
 sql:[
  ['DELETE','Кестедегі жолдарды жою'],['LIMIT','Нәтижедегі жолдар санын шектеу'],
  ['DISTINCT','Қайталанатын нәтижелерді алып тастау'],['GROUP BY','Бірдей мәндері бар жолдарды топтау'],
  ['AVG','Орташа мәнді есептеу'],['SUM','Мәндердің қосындысын есептеу'],
  ['NOT NULL','Бағанның бос мән қабылдауына тыйым салу'],['PRIMARY KEY','Жолды бірегей анықтайтын кілт'],
 ],
 cpp:[
  ['DOUBLE','Бөлшек санға арналған түр'],['CHAR','Бір таңбаға арналған түр'],['VOID','Мән қайтарылмайтынын көрсету'],
  ['INCLUDE','Тақырып файлын қосу'],['SIZE','Контейнердегі элементтер санын алу'],
  ['PUSH_BACK','Вектордың соңына элемент қосу'],['NEW','Жадты динамикалық түрде бөлу'],['BREAK','Циклден шығу'],
 ],
 java:[
  ['INT','Бүтін сан түрі'],['DOUBLE','Бөлшек сан түрі'],['NEW','Жаңа нысан жасау'],
  ['STATIC','Мүшенің классқа тиесілі екенін көрсету'],['VOID','Әдіс мән қайтармайтынын көрсету'],
  ['EXTENDS','Басқа кластан мұра алу'],['ARRAYLIST','Өлшемі өзгеретін тізім'],
  ['BREAK','Циклді немесе switch тармағын тоқтату'],
 ],
};
const bugChallenges={
 python:[
  ['Сәлем! мәтінін экранға шығар.','print("Сәлем!)',['print("Сәлем!")','print(Сәлем!)','print["Сәлем!"]'],'print() үшін дөңгелек жақша және жұп тырнақша керек.'],
  ['x оң болса, «Иә» сөзін шығар.','x = 4\nif x > 0\n    print("Иә")',['x = 4\nif x > 0:\n    print("Иә")','x = 4\nif x => 0:\n    print("Иә")','x = 4\nif x > 0;\n    print("Иә")'],'Python-да if шарты қос нүктемен аяқталады.'],
  ['Цикл 0, 1, 2 сандарын шығарсын.','for n in range(2):\n    print(n)',['for n in range(3):\n    print(n)','for n in range(1, 3):\n    print(n)','for n in range(4):\n    print(n)'],'range тоқтау мәнін қоспайды.'],
  ['Тізімнің соңына 3 санын қос.','items = [1, 2]\nitems.add(3)',['items = [1, 2]\nitems.append(3)','items = [1, 2]\nitems.pop(3)','items = [1, 2]\nitems.append([3])'],'append бір элемент қосады.'],
  ['Қосу нәтижесі 5 деген сан болсын.','result = "2" + "3"',['result = 2 + 3','result = "2" + "3"','result = 2 * 3'],'Тырнақша ішіндегі мән — мәтін.'],
  ['Екі элементтің біріншісін ал.','names = ["Ару", "Дана"]\nprint(names[1])',['names = ["Ару", "Дана"]\nprint(names[0])','names = ["Ару", "Дана"]\nprint(names[2])','names = ["Ару", "Дана"]\nprint(names[-1])'],'Тізімдегі алғашқы индекстің мәні — 0.'],
 ],
 js:[
  ['5 санын консольге шығар.','console.print(5);',['console.log(5);','console.log = 5;','console(5);'],'Хабар шығару әдісі — log().'],
  ['Ұпайды кейін өзгертуге мүмкіндік бер.','const score = 0;\nscore = 10;',['let score = 0;\nscore = 10;','const score = 0;\nscore = 10;','let score = 0;\nlet score = 10;'],'let арқылы жарияланған мәнді қайта тағайындауға болады.'],
  ['Массивтің соңына «A» қос.','const items = [];\nitems.add("A");',['const items = [];\nitems.push("A");','const items = [];\nitems.pop("A");','const items = [];\nitems = ["A"];'],'push() массив соңына қосады.'],
  ['Функция екі есе үлкен мән қайтарсын.','function double(x) { x * 2; }',['function double(x) { return x * 2; }','function double(x) { return x + 2; }','function double(x) { console.log(x * 2); }'],'return нәтижені шақырушыға қайтарады.'],
  ['Массив ұзындығын ал.','const count = [1, 2].length();',['const count = [1, 2].length;','const count = [1, 2].size;','const count = [1, 2].count();'],'length — қасиет, жақша қойылмайды.'],
  ['Тек сандық 3 мәнімен қатаң салыстыр.','const ok = value == 3;',['const ok = value === 3;','const ok = value === "3";','const ok = value !== 3;'],'=== мәнді де, түрді де тексереді.'],
 ],
 sql:[
  ['students кестесінен name бағанын ал.','SELECT name IN students;',['SELECT name FROM students;','SELECT students FROM name;','SELECT name WHERE students;'],'Кесте FROM сөзінен кейін жазылады.'],
  ['Тек ұпайы 10-нан жоғары жолдарды ал.','SELECT * FROM scores IF points > 10;',['SELECT * FROM scores WHERE points > 10;','SELECT * FROM scores WHERE points >= 10;','SELECT * FROM scores HAVING points > 10;'],'Жолдарды WHERE арқылы сүз. «Жоғары» дегені >.'],
  ['Кестедегі барлық жолды сана.','SELECT SUM(*) FROM scores;',['SELECT COUNT(*) FROM scores;','SELECT COUNT(points) FROM scores;','SELECT AVG(points) FROM scores;'],'COUNT(*) NULL мәндері бар жолдарды да санайды.'],
  ['Ұпайларды ең үлкенінен бастап көрсет.','SELECT points FROM scores ORDER BY points ASC;',['SELECT points FROM scores ORDER BY points DESC;','SELECT points FROM scores GROUP BY points;','SELECT points FROM scores ORDER BY points;'],'DESC — кему реті.'],
  ['Тек алғашқы үш жолды ал.','SELECT name FROM students LIMIT 4;',['SELECT name FROM students LIMIT 3;','SELECT name FROM students OFFSET 3;','SELECT name FROM students LIMIT 2;'],'LIMIT көрсетілетін жолдар санын шектейді.'],
  ['Аты қайталанбайтын тізім ал.','SELECT name FROM students;',['SELECT DISTINCT name FROM students;','SELECT ALL name FROM students;','SELECT COUNT(name) FROM students;'],'DISTINCT қайталанатын мәндерді алып тастайды.'],
 ],
 cpp:[
  ['5 санын консольге шығар.','std::cout >> 5;',['std::cout << 5;','std::cin >> 5;','std::cout = 5;'],'cout ағынына жазу үшін << қолданылады.'],
  ['Бүтін x айнымалысын дұрыс жарияла.','int x = 4',['int x = 4;','int x == 4;','x int = 4;'],'Нұсқау нүктелі үтірмен аяқталады.'],
  ['Пернетақтадан x мәнін оқы.','std::cin << x;',['std::cin >> x;','std::cout << x;','std::cin = x;'],'cin арқылы оқу бағыты — >>.'],
  ['Массивтің алғашқы элементін ал.','int a[] = {2, 5};\nint first = a[1];',['int a[] = {2, 5};\nint first = a[0];','int a[] = {2, 5};\nint first = a[2];','int a[] = {2, 5};\nint first = a[-1];'],'Алғашқы индекс — 0.'],
  ['Функция нәтижені шақырушыға қайтарсын.','int doubleIt(int x) { x * 2; }',['int doubleIt(int x) { return x * 2; }','int doubleIt(int x) { return x + 2; }','void doubleIt(int x) { x * 2; }'],'Нәтижені беретін нұсқау — return.'],
  ['Бөлшек бөлігін сақта.','int price = 2.5;',['double price = 2.5;','bool price = 2.5;','int price = 2.5;'],'double бөлшек бөлігін сақтайды.'],
 ],
 java:[
  ['«Сәлем» сөзін жеке жолға шығар.','System.out.println("Сәлем")',['System.out.println("Сәлем");','System.out.print("Сәлем");','system.out.println("Сәлем");'],'println жаңа жол қосады, нұсқау ; таңбасымен аяқталады.'],
  ['Мәтін түрін дұрыс жаз.','string name = "Aru";',['String name = "Aru";','int name = "Aru";','String name = \'Aru\';'],'String бас әріптен басталады, мәтін қос тырнақшада жазылады.'],
  ['Массив ұзындығын ал.','int[] a = {1, 2};\nint n = a.length();',['int[] a = {1, 2};\nint n = a.length;','int[] a = {1, 2};\nint n = a.size();','int[] a = {1, 2};\nint n = a.length(0);'],'Java массивінде length — қасиет.'],
  ['Логикалық мәнді жарияла.','bool ready = true;',['boolean ready = true;','Boolean ready = "true";','int ready = true;'],'Java-дағы логикалық примитивтің аты — boolean.'],
  ['Әдіс екі есе мән қайтарсын.','static int twice(int x) { x * 2; }',['static int twice(int x) { return x * 2; }','static int twice(int x) { return x + 2; }','static void twice(int x) { x * 2; }'],'return нәтиже беру үшін қолданылады.'],
  ['Тізімнен бірінші мәнді ал.','int[] a = {3, 7};\nint first = a[1];',['int[] a = {3, 7};\nint first = a[0];','int[] a = {3, 7};\nint first = a[2];','int[] a = {3, 7};\nint first = a[-1];'],'Индекстер 0-ден басталады.'],
 ],
};

