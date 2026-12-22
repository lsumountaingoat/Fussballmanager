/**
 * Namenslisten je Sprachraum. Häufige Namen stehen vorn und werden öfter gezogen.
 * Reine Vor- und Nachnamen aus dem Alltag; bekannte reale Spieler sortiert reserved-names.ts aus.
 */
const words = (text: string): readonly string[] => text.trim().split(/\s+/).map((word) => word.replaceAll('_', ' '));

export interface NamePool {
  readonly first: readonly string[];
  readonly last: readonly string[];
}

export const NAME_POOLS = {
  en: {
    first: words(`Jack Harry Oliver George Charlie Thomas James William Jacob Alfie Joshua Oscar Henry Samuel Joseph Ethan Daniel Max Lucas Archie Logan Leo Isaac Benjamin Edward Freddie
      Adam Alexander Mason Ryan Luke Dylan Harrison Finley Jake Connor Callum Nathan Liam Matthew Toby Reuben Elliot Louis Theo Aaron Jamie Kieran Owen Bradley Tyler Ben Cameron Lewis Rhys
      Morgan Scott Ashley Curtis Dominic Frankie Billy Bobby Joel Kyle Jordan Reece Sean Robert Michael David Peter Simon Stanley Albert Arthur Hugo Rory Felix Caleb Zachary Gabriel Miles Corey Danny Grant Elijah Seth`),
    last: words(`Smith Jones Taylor Brown Williams Wilson Johnson Davies Robinson Wright Thompson Evans Walker White Roberts Green Hall Wood Jackson Clarke Harrison Scott Turner Hill Moore Cooper Ward Morris King Watson
      Baker Morgan Patel Young Allen Mitchell James Anderson Phillips Lee Bell Parker Davis Bennett Miller Cook Shaw Cox Richardson Marshall Collins Carter Gray Hughes Ellis Adams Foster Webb Mills Rogers Knight Palmer
      Barnes Dixon Hunt Fisher Mason Matthews Harvey Butler Holmes Stevens Pearson Rose Stone Spencer Payne Murray Grant Reynolds Graham Gibson Austin Barker Lawson Reid Ford Hart Chapman Lane Bishop Burton Walsh
      Hudson Riley Booth Dean Lowe Porter Sutton Crawford Hopkins Berry Fletcher Newton Barrett Bates Parsons Goddard Whitfield Ashworth Hargreaves Pickering Thornton Wheatley Ramsden Holloway Bramley Cartwright Draper
      Eastwood Fenwick Garside Hollins Ingram Jessop Kershaw Langley Maddock Norris Oakes Pritchard Quinn Radcliffe Slater Tindall Underhill Vickers Whittaker Yardley Aldridge Birchall Calloway Dunning Elliston Farrow`),
  },
  de: {
    first: words(`Lukas Leon Finn Jonas Paul Luca Maximilian Felix Noah Tim Julian Niklas Jan Tobias Moritz Philipp Simon Fabian David Alexander Jakob Elias Ben Florian Dominik Marvin Daniel Lars Nico Kevin Sebastian
      Marcel Patrick Robin Dennis Christian Marco Johannes Matthias Benedikt Vincent Till Erik Malte Henrik Oskar Anton Emil Theo Linus Hannes Jannik Kilian Raphael Samuel Adrian Marius Bastian Pascal Sven Timo Justus
      Konstantin Leopold Mats Ole Piet Ruben Silas Valentin Yannick Arne Bjarne Constantin Frederik Gregor Hendrik Joshua Levin Magnus Nils Richard Stefan Torben`),
    last: words(`Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Schäfer Koch Bauer Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Schmitt Werner Krause
      Meier Lehmann Schmid Schulze Maier Köhler Herrmann König Walter Mayer Huber Kaiser Fuchs Peters Lang Scholz Möller Weiss Jung Hahn Schubert Vogel Friedrich Keller Günther Frank Berger Winkler Roth Beck Lorenz Baumann
      Franke Albrecht Schuster Simon Ludwig Böhm Winter Kraus Martin Schumacher Krämer Vogt Stein Jäger Otto Sommer Gross Seidel Heinrich Brandt Haas Schreiber Graf Dietrich Ziegler Kuhn Kühn Pohl Engel Horn Busch Bergmann
      Thomas Voigt Sauer Arnold Wolff Pfeiffer Ackermann Brinkmann Dresen Ebert Falk Gerlach Hentschel Iversen Janssen Kessler Lindner Mertens Nowak Oberländer Pütz Rademacher Steinbach Thiele Ullrich Vollmer Wiegand Zander
      Ahrens Bachmann Conrad Diekmann Eggert Freitag Geiger Heller Imhof Jahn Kremer Lohmann Marx Noack Osterkamp Petersen Quandt Reuter`),
  },
  chde: {
    first: words(`Luca Noah Nico Joel Jan Tim Simon David Lukas Fabian Michael Marco Silvan Dario Yannick Jonas Pascal Kevin Cédric Loris Elia Samuel Raphael Dominik Patrick Sven Adrian Livio Remo Roman Manuel Reto Janik
      Gian Andrin Flavio Nils Severin Matteo Robin Elias Levin Ramon Beat Urs Stefan Thierry Mauro Nando Corsin`),
    last: words(`Müller Meier Schmid Keller Weber Huber Schneider Meyer Steiner Fischer Gerber Brunner Baumann Frei Zimmermann Moser Widmer Wyss Graf Roth Baumgartner Suter Kaufmann Bühler Bucher Hofer Lehmann Marti Frey Bieri
      Ammann Zürcher Bachmann Arnold Wüthrich Egli Aebi Aeschlimann Amstutz Bär Bänziger Beeler Bösch Brändli Burri Camenzind Christen Dubach Eberle Fankhauser Flückiger Furrer Gasser Glauser Hänni Hess Hofstetter Hug Imhof
      Inderbitzin Jost Kälin Kunz Küng Leuenberger Lüthi Mäder Nussbaum Odermatt Pfister Portmann Rüegg Ryser Schär Schnyder Siegenthaler Stalder Studer Thalmann Trachsel Tschanz Vogel Wäfler Wenger Zaugg Zbinden Zurbriggen`),
  },
  fr: {
    first: words(`Lucas Hugo Théo Nathan Enzo Louis Léo Gabriel Arthur Jules Maxime Antoine Thomas Alexandre Clément Baptiste Romain Quentin Mathis Valentin Adrien Florian Kévin Nicolas Julien Dylan Corentin Axel Loïc Benjamin
      Tristan Bastien Simon Rémi Damien Victor Martin Paul Matthieu Guillaume Alexis Yanis Noé Sacha Robin Esteban Evan Gaëtan Fabien Cyril Jérémy Mathéo Rayan Samuel`),
    last: words(`Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garcia David Bertrand Roux Vincent Fournier Morel Girard André Mercier Dupont Lambert Bonnet François Martinez Legrand
      Garnier Faure Rousseau Blanc Guérin Boyer Chevalier Perrin Gauthier Masson Marchand Duval Denis Dumont Marie Lemaire Noël Meunier Brunet Blanchard Barbier Renaud Aubert Rolland Caron Giraud Leclerc Vidal Bourgeois
      Renard Picard Gaillard Delorme Charpentier Vasseur Poirier Carpentier Baron Hubert Besson Delattre Fontaine Germain Lacombe Maréchal Navarre Pasquier Rivière Savary Tessier Valentin`),
  },
  chfr: {
    first: words(`Lucas Nathan Théo Loïc Maxime Nicolas Julien Quentin Arnaud Bastien Kevin Samuel Dylan Yann Mathieu Robin Simon Gaël Alexandre Thibault David Damien Noah Arthur Adrien Valentin Jérémie Grégory Sébastien Cyril`),
    last: words(`Favre Rochat Blanc Bonvin Martin Jaquet Monnier Chappuis Perret Reymond Gay Cuche Genoud Piguet Rey Roulin Savoy Aubert Berset Besson Bovet Burnier Chevalley Corboz Cornu Crausaz Delacrétaz Demierre Dufour Fasel
      Fournier Gaillard Gachet Golay Grandjean Guex Jaton Jordan Magnin Maillard Métraux Moret Morard Pasche Pittet Rapin Ruffieux Tissot Vuilleumier Wicht`),
  },
  it: {
    first: words(`Francesco Alessandro Lorenzo Andrea Leonardo Mattia Matteo Gabriele Riccardo Davide Tommaso Giuseppe Federico Marco Antonio Luca Simone Samuele Pietro Giovanni Filippo Edoardo Nicolò Michele Emanuele Giacomo Alberto
      Daniele Stefano Roberto Christian Salvatore Vincenzo Diego Manuel Nicola Cristian Alessio Enrico Jacopo Fabio Dario Giulio Raffaele Elia`),
    last: words(`Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone Longo
      Gentile Martinelli Vitale Lombardo Serra Coppola Marchetti Parisi Villa Conte Ferraro Ferri Fabbri Bianco Marini Grasso Valentini Messina Sala Gatti Pellegrini Palumbo Sanna Farina Rizzi Monti Cattaneo Morelli Amato
      Silvestri Mazza Testa Grassi Pellegrino Carbone Giuliani Benedetti Barone Rossetti Caputo Montanari Guerra Palmieri Bernardi Martino Fiore`),
  },
  es: {
    first: words(`Alejandro Daniel Pablo David Adrián Álvaro Javier Sergio Carlos Hugo Marcos Jorge Diego Raúl Iván Rubén Miguel Mario Víctor Óscar Antonio Manuel Samuel Luis Alberto Jesús Aitor Iker Gonzalo Rodrigo Ignacio Francisco
      José Juan Ángel Fernando Nicolás Gabriel Guillermo Héctor Ismael Jaime Joel Lucas Mateo Martín Izan Unai Asier Ander Gorka Xabier Roberto Rafael Pedro Santiago Enrique Cristian Borja Darío Eric Arnau Pol Marc Jordi Oriol Biel`),
    last: words(`García Rodríguez González Fernández López Martínez Sánchez Pérez Gómez Martín Jiménez Ruiz Hernández Díaz Moreno Muñoz Álvarez Romero Alonso Gutiérrez Navarro Torres Domínguez Vázquez Ramos Gil Ramírez Serrano Blanco Molina
      Morales Suárez Ortega Delgado Castro Ortiz Rubio Marín Sanz Núñez Iglesias Medina Garrido Cortés Castillo Santos Lozano Guerrero Cano Prieto Méndez Cruz Calvo Gallego Vidal León Márquez Herrera Peña Flores Cabrera Campos Vega
      Fuentes Carrasco Diez Caballero Reyes Nieto Aguilar Pascual Santana Herrero Lorenzo Montero Hidalgo Giménez Ibáñez Ferrer Durán Santiago Benítez Mora Vicente Vargas Arias Carmona Crespo Román Pastor Soto Sáez Velasco Moya
      Soler Parra Esteban Bravo Gallardo Rojas Etxeberria Goikoetxea Aranburu Zabala Puig Serra Ribas Bosch Casals Quintana Lorca Salcedo Barroso Tejada Villalba Olmedo Pizarro Cordero Segura Baena`),
  },
  latam: {
    first: words(`Juan Luis Carlos Santiago Matías Sebastián Andrés Felipe Camilo Facundo Agustín Nicolás Diego Alejandro Joaquín Mateo Tomás Emiliano Maximiliano Gonzalo Martín Franco Bruno Ezequiel Leandro Cristian Julián Esteban Iván Jhon
      Jefferson Brayan Kevin Edwin Wilmer Yerson Ramiro Gustavo Hernán Ignacio Federico Rodrigo Damián Axel Thiago Valentín Lisandro Nahuel Fabricio Óscar Miguel Jorge Ricardo Eduardo César Ángel Jesús`),
    last: words(`González Rodríguez Gómez Fernández López Díaz Martínez Pérez García Sánchez Romero Sosa Torres Álvarez Ruiz Ramírez Flores Acosta Benítez Medina Herrera Suárez Aguirre Giménez Gutiérrez Pereyra Rojas Molina Castro Ortiz Silva
      Núñez Luna Juárez Cabrera Ríos Ferreyra Godoy Morales Domínguez Moreno Peralta Vega Carrizo Quiroga Castillo Ledesma Muñoz Ojeda Ponce Vera Vázquez Villalba Cardozo Navarro Ramos Coronel Córdoba Figueroa Bustos Maldonado Salazar Valencia
      Cuesta Mosquera Caicedo Hurtado Quintero Restrepo Arboleda Murillo Zapata Cárdenas Mejía Palacios Vargas Guerrero Ortega Cruz Reyes Morán Espinoza Cevallos Zambrano Insaurralde`),
  },
  pt: {
    first: words(`João Miguel Pedro Tiago Diogo Rui André Bruno Gonçalo Francisco Ricardo Rafael Daniel Nuno Hugo Luís Afonso Tomás Rodrigo Duarte Martim Bernardo Fábio Vasco Simão Henrique Guilherme Gustavo Lucas Mateus Gabriel Vinícius
      Felipe Caio Thiago Matheus Leandro Igor Renan Danilo Everton Wesley Davi Murilo Otávio Breno Kauã Yuri Alan Marcelo`),
    last: words(`Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Fernandes Gonçalves Gomes Lopes Marques Alves Almeida Ribeiro Pinto Carvalho Teixeira Moreira Correia Mendes Nunes Soares Vieira Monteiro Cardoso Rocha Neves
      Coelho Cruz Cunha Pires Ramos Reis Simões Antunes Matos Fonseca Machado Araújo Barbosa Tavares Lourenço Castro Figueiredo Azevedo Freitas Barros Lima Souza Nascimento Moura Andrade Batista Campos Dias Duarte Farias Guimarães
      Leite Macedo Nogueira Peixoto Queiroz Rezende Sampaio Toledo Viana Xavier Bastos Brandão`),
  },
  nl: {
    first: words(`Daan Sem Lucas Levi Finn Bram Milan Thijs Luuk Jesse Lars Tim Ruben Thomas Jayden Stijn Max Sven Niels Koen Joost Pieter Wout Jasper Rik Bas Gijs Jelle Mees Teun Tijn Robbe Arne Senne Jonas Simon Brecht Dries Kobe Maarten`),
    last: words(`Jansen Bakker Visser Smit Meijer Mulder Bos Vos Peters Hendriks Dekker Brouwer Dijkstra Smits Kuipers Veenstra Kok Jacobs Vermeulen Schouten Willems Hoekstra Koster Prins Huisman Postma Kuiper Verhoeven Maas Peeters Janssens
      Maes Willemsen Claes Goossens Wouters Aerts Hermans Lemmens Michiels Van_Dam Van_Leeuwen De_Wit De_Boer Van_Beek De_Graaf Van_Loon De_Smet Van_Damme Verstraete Boogaard Terpstra Zijlstra Nijhuis`),
  },
  nordic: {
    first: words(`Emil Oliver William Lucas Noah Magnus Mikkel Rasmus Frederik Mathias Kasper Jonas Anders Nikolaj Sebastian Tobias Henrik Sander Kristian Lars Erik Axel Viktor Filip Gustav Isak Elias Hampus Linus Albin Oskar Ludvig Simon
      Jakob Andreas Martin Håkon Sondre Eirik Jesper Joakim Niklas Adam Nils`),
    last: words(`Hansen Johansen Olsen Larsen Andersen Pedersen Nilsen Kristiansen Jensen Karlsen Johansson Andersson Karlsson Nilsson Eriksson Larsson Olsson Persson Svensson Gustafsson Pettersson Jonsson Nielsen Christensen Rasmussen Sørensen
      Petersen Madsen Møller Holm Lund Berg Lindberg Lindström Lindgren Bergström Sandberg Strand Solberg Haugen Hagen Bakken Moen Dahl Eide Nygaard Thorsen Vestergaard Kjær Bjerre Damgaard Østergaard Sjöberg Ekström Hedlund`),
  },
  finnish: {
    first: words(`Eetu Juho Aleksi Ville Antti Mikko Lauri Joona Niko Santeri Otto Elias Onni Eero Matias Tuomas Jere Roope Valtteri Samuli`),
    last: words(`Korhonen Virtanen Mäkinen Nieminen Mäkelä Hämäläinen Laine Heikkinen Koskinen Järvinen Lehtonen Lehtinen Saarinen Salminen Heinonen Niemi Heikkilä Salonen Kinnunen Turunen Salo Laitinen Tuominen Rantanen Karjalainen`),
  },
  icelandic: {
    first: words(`Jón Sigurður Guðmundur Gunnar Ólafur Einar Kristján Magnús Stefán Jóhann Björn Bjarni Árni Helgi Arnar Davíð Birkir Aron Viðar Hörður`),
    last: words(`Jónsson Sigurðsson Guðmundsson Gunnarsson Ólafsson Einarsson Kristjánsson Magnússon Stefánsson Jóhannsson Björnsson Bjarnason Árnason Helgason Arnarsson Davíðsson Pálsson Karlsson Ragnarsson Þorsteinsson`),
  },
  pl: {
    first: words(`Jakub Kacper Mateusz Szymon Filip Michał Dawid Bartosz Piotr Maciej Kamil Adrian Patryk Damian Wojciech Tomasz Paweł Krzysztof Marcin Łukasz Oskar Igor Dominik Konrad Hubert Sebastian Artur Rafał Grzegorz Norbert`),
    last: words(`Nowak Kowalski Wiśniewski Wójcik Kowalczyk Kamiński Zieliński Szymański Woźniak Dąbrowski Kozłowski Jankowski Mazur Kwiatkowski Krawczyk Kaczmarek Piotrowski Grabowski Zając Pawłowski Michalski Król Wieczorek Jabłoński Wróbel
      Nowakowski Majewski Olszewski Stępień Malinowski Jaworski Adamczyk Dudek Nowicki Pawlak Górski Witkowski Walczak Sikora Baran Rutkowski Michalak Szewczyk Ostrowski Tomaszewski`),
  },
  czech: {
    first: words(`Jakub Jan Tomáš Adam Ondřej Martin Lukáš Matěj Vojtěch David Filip Daniel Petr Michal Marek Pavel Jiří Patrik Dominik Štěpán Samuel Matúš Peter Juraj Branislav Roman Milan Radek Denis Kryštof`),
    last: words(`Novák Svoboda Novotný Dvořák Černý Procházka Kučera Veselý Horák Němec Pokorný Marek Pospíšil Hájek Jelínek Král Růžička Beneš Fiala Sedláček Doležal Zeman Kolář Krejčí Urban Vaněk Blažek Kříž Kovář Bartoš Horváth Kováč Varga Tóth
      Nagy Baláž Molnár Lukáč Polák Hudák Gajdoš Kollár Hruška Holub Šimek`),
  },
  hungarian: {
    first: words(`Bence Máté Dávid Ádám Dániel Balázs Tamás Gergő Márk Zoltán Péter Attila Kristóf Levente Dominik Áron Norbert Botond Milán Krisztián Roland Barnabás Zsolt Gábor`),
    last: words(`Nagy Kovács Tóth Szabó Horváth Varga Kiss Molnár Németh Farkas Balogh Papp Takács Juhász Lakatos Mészáros Oláh Simon Rácz Fekete Szilágyi Török Fehér Balázs Gál Kis Szűcs Kocsis Pintér Fodor Orsós Szalai Sipos Magyar Lukács`),
  },
  balkan: {
    first: words(`Luka Ivan Marko Filip Nikola Stefan Josip Mateo Petar Ante Aleksandar Lazar Vuk Dušan Miloš Matej Dino Amar Haris Tarik Kenan Edin Admir Nemanja Uroš Jovan Andrej Žan Jan Tilen David Domagoj Karlo Borna Vedran Goran Zoran Igor Damir Emir`),
    last: words(`Horvat Kovačević Babić Marić Jurić Novak Kovačić Knežević Vuković Marković Petrović Matić Tomić Pavlović Kovač Božić Blažević Grgić Pavić Radić Perić Filipović Šarić Lovrić Vidović Perković Popović Jovanović Nikolić Đorđević
      Stojanović Ilić Stanković Milošević Todorović Ristić Hodžić Hadžić Čengić Delić Demirović Halilović Mujić Omerović Zupan Krajnc Zupančič Potočnik Mlakar Kos Hribar Božinovski Trajkovski Dimitrov Nikolovski`),
  },
  albanian: {
    first: words(`Arben Blerim Besnik Ardit Enis Fatos Gentian Ilir Kushtrim Liridon Mentor Valon Shpend Armend Leart Dren Rinor Erion Klajdi Altin Endrit Flamur Visar Granit Labinot Bujar Edon Lorik Fisnik Arber`),
    last: words(`Krasniqi Gashi Berisha Morina Shala Hoxha Kelmendi Bytyqi Hasani Rexhepi Thaqi Osmani Haliti Sadiku Maliqi Zeqiri Ademi Hyseni Kryeziu Ramadani Aliu Selimi Bajrami Limani Dervishi Cela Marku Leka Gjoka Prifti Basha Duka Halili Bislimi Avdiu`),
  },
  greek: {
    first: words(`Giorgos Dimitris Konstantinos Ioannis Nikolaos Panagiotis Vasilis Christos Athanasios Michalis Alexandros Evangelos Spyros Manolis Thanos Stefanos Petros Antonis Andreas Sotiris`),
    last: words(`Papadopoulos Vlachos Angelopoulos Nikolaidis Georgiou Karagiannis Papadakis Oikonomou Christou Athanasiou Makris Dimitriou Antoniou Ioannidis Konstantinidis Samaras Kalogeras Panagopoulos Economou Alexiou Galanis Lambrou Stamatis Theodorou Vasileiou`),
  },
  romanian: {
    first: words(`Andrei Alexandru Ștefan Mihai Ionuț Gabriel Cristian Bogdan Răzvan Vlad Darius Marius Adrian Florin Denis Robert Claudiu Sorin Cătălin Radu Octavian Tudor`),
    last: words(`Popa Popescu Ionescu Radu Dumitru Stan Stoica Gheorghe Matei Ciobanu Rusu Constantin Marin Tudor Dobre Barbu Nistor Florea Moldovan Enache Preda Lungu Oprea Munteanu Sandu Neagu Voicu Cojocaru Iordache Manole`),
  },
  slavic: {
    first: words(`Artem Maksym Dmytro Andriy Oleksandr Danylo Ivan Bohdan Vladyslav Mykola Yaroslav Roman Denys Illia Kyrylo Nikita Maxim Daniil Alexey Sergey Pavel Anton Kirill Ilya Egor Konstantin Vadim Ruslan Timofey Gleb`),
    last: words(`Kovalenko Bondarenko Tkachenko Kravchenko Oliynyk Shevchuk Boyko Lysenko Marchenko Melnyk Savchenko Rudenko Petrenko Moroz Klymenko Pavlenko Hrytsenko Ivanov Smirnov Kuznetsov Popov Sokolov Lebedev Kozlov Novikov Morozov Volkov
      Solovyov Vasiliev Zaitsev Pavlov Semenov Golubev Vinogradov Bogdanov Vorobyov Fedorov Belov Komarov Orlov`),
  },
  turkish: {
    first: words(`Mehmet Mustafa Ahmet Emre Yusuf Burak Can Kerem Ömer Ali Hakan Murat Furkan Enes Berkay Deniz Eren Arda Mert Onur Serkan Umut Volkan Baris Cem Efe Kaan Ozan Tolga Ufuk`),
    last: words(`Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Korkmaz Çakır Erdoğan Acar Aktaş Güneş Bozkurt Taş Avcı Karaca Tekin Ünal Güler Keskin Bulut Sarı Toprak Uysal Coşkun`),
  },
  arabic: {
    first: words(`Mohamed Ahmed Youssef Omar Karim Amine Bilal Hamza Ilyas Mehdi Anas Ayoub Zakaria Reda Sofiane Nabil Walid Samir Rachid Tarek Mahmoud Hassan Khaled Ibrahim Ziad Marwan Ismail Yassine Achraf Adil Fares Amir`),
    last: words(`Alaoui Benali Bennani Cherkaoui El_Idrissi Fassi Haddad Hamdi Idrissi Kabbaj Lahlou Mansouri Naciri Ouazzani Rahmani Saidi Tazi Ziani Amrani Belkacem Boudiaf Bouzid Cherif Djebbar Ferhat Guerfi Hamidi Khelifi Larbi Messaoudi Ouali
      Slimani Zeroual Abdallah El_Sayed Farouk Gamal Hosny Kamel Mostafa Nasser Ramadan Salem Shawky Taha Zaki Ashour Fathy`),
  },
  persian: {
    first: words(`Ali Mohammad Hossein Reza Amir Mehdi Saeed Omid Milad Ehsan Arash Farhad Kaveh Siavash Behnam Navid Pouya Shahin Vahid Yasin`),
    last: words(`Ahmadi Mohammadi Hosseini Karimi Rezaei Moradi Jafari Rahimi Heidari Sadeghi Mousavi Kazemi Ebrahimi Akbari Ghasemi Abbasi Bagheri Norouzi Shahbazi Tavakoli Yazdani Zamani Farahani Khosravi Soltani`),
  },
  westafrican: {
    first: words(`Mamadou Moussa Ibrahima Ousmane Abdoulaye Cheikh Amadou Boubacar Seydou Souleymane Modou Lamine Issa Adama Bakary Drissa Yaya Sékou Aliou Pape Demba Babacar Fodé Idrissa Hamed Serge Wilfried Franck Arouna Salif`),
    last: words(`Diallo Traoré Coulibaly Diarra Keita Koné Touré Camara Cissé Sow Ba Diop Ndiaye Fall Gueye Faye Sarr Seck Sy Thiam Mbaye Diouf Niang Dembélé Sissoko Sangaré Konaté Doumbia Fofana Bamba Ouattara Kouassi Yao Kouamé Gnamien Sidibé Samaké Maïga
      Bagayoko Dao Sylla Baldé Kanté Diaby Diawara`),
  },
  anglowest: {
    first: words(`Emmanuel Samuel Daniel Victor Peter Joseph David Michael John Chidi Emeka Kelechi Obinna Chukwuma Ikechukwu Tunde Segun Femi Babatunde Kehinde Taiwo Musa Sani Kwame Kofi Yaw Kwabena Kojo Nana Ebenezer Godwin Sunday Precious Blessing Uche Ifeanyi`),
    last: words(`Okafor Okonkwo Eze Nwosu Adeyemi Adebayo Ogunleye Balogun Okoro Nnamdi Obi Chukwu Ibrahim Musa Abubakar Bello Mohammed Okeke Uche Onyeka Igwe Olawale Oyelaran Akande Danjuma Mensah Owusu Boateng Asante Appiah Osei Agyeman Amoah Antwi Frimpong
      Addo Annan Quaye Tetteh Ofori Sarpong Nkrumah Bonsu Darko`),
  },
  centralafrican: {
    first: words(`Jean Christian Patrick Samuel Joël Arnaud Yannick Cédric Hervé Fabrice Merveille Glody Jonathan Chancel Trésor Dieumerci Junior Francis Georges Eric Olivier Landry Martin Pierre`),
    last: words(`Mbala Kabongo Ilunga Mukendi Tshibangu Kalala Kasongo Mutombo Ngoy Lumbala Mbuyi Nsimba Luyeye Makiese Bolingi Mouafo Ngono Essomba Atangana Mballa Ndzana Ebanda Abega Bilong Elanga Fotso Kamga Tchamba Njoya Ewane Biyong
      Ondobo Zoa Nkeng`),
  },
  japanese: {
    first: words(`Haruto Yuto Sota Yuki Hayato Haruki Ryusei Koki Sora Riku Takumi Kaito Ryota Daiki Shota Kenta Naoki Tsubasa Ren Hiroto Kazuki Yusuke Shun Taiga Itsuki`),
    last: words(`Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Saito Mori Ikeda Hashimoto Abe Ishikawa Ogawa Goto Okada Hasegawa Murakami Fujita Kondo Sakamoto Aoki Nishimura`),
  },
  korean: {
    first: words(`Min-jun Seo-jun Do-yun Ji-ho Jun-seo Hyun-woo Ji-hoon Sung-min Jae-won Dong-hyun Seung-ho Tae-yang Young-jae Kyung-soo Jin-woo Sang-hyun Woo-jin Min-ho In-su Joon-ho`),
    last: words(`Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Yoo Hong Moon Yang Bae Baek Nam`),
  },
} as const satisfies Record<string, NamePool>;

export type NamePoolKey = keyof typeof NAME_POOLS;

/** Anteile der Sprachräume je Land. Ein Test prüft, dass jedes Land vorkommt. */
export const NATION_POOLS: Record<string, Partial<Record<NamePoolKey, number>>> = {
  england: { en: 87, anglowest: 8, westafrican: 3, arabic: 2 },
  wales: { en: 100 },
  scotland: { en: 100 },
  ireland: { en: 100 },
  usa: { en: 70, latam: 22, anglowest: 8 },
  canada: { en: 68, fr: 20, arabic: 6, anglowest: 6 },
  australia: { en: 80, balkan: 10, greek: 5, it: 5 },
  germany: { de: 76, turkish: 9, pl: 5, balkan: 4, arabic: 3, westafrican: 3 },
  austria: { de: 82, balkan: 12, turkish: 6 },
  switzerland: { chde: 46, chfr: 20, it: 8, balkan: 8, albanian: 10, pt: 3, westafrican: 3, turkish: 2 },
  spain: { es: 92, latam: 3, arabic: 2, westafrican: 3 },
  france: { fr: 55, westafrican: 22, arabic: 15, centralafrican: 8 },
  belgium: { nl: 50, fr: 25, arabic: 12, centralafrican: 13 },
  netherlands: { nl: 80, arabic: 12, turkish: 8 },
  portugal: { pt: 100 },
  brazil: { pt: 100 },
  italy: { it: 100 },
  argentina: { latam: 78, it: 22 },
  uruguay: { latam: 85, it: 15 },
  mexico: { latam: 100 }, colombia: { latam: 100 }, ecuador: { latam: 100 }, paraguay: { latam: 100 }, venezuela: { latam: 100 }, chile: { latam: 100 },
  morocco: { arabic: 100 }, algeria: { arabic: 100 }, egypt: { arabic: 100 },
  senegal: { westafrican: 100 }, ivoryCoast: { westafrican: 100 }, mali: { westafrican: 100 },
  nigeria: { anglowest: 100 }, ghana: { anglowest: 100 },
  drCongo: { centralafrican: 100 }, cameroon: { centralafrican: 100 },
  norway: { nordic: 100 }, sweden: { nordic: 100 }, denmark: { nordic: 100 }, finland: { finnish: 100 }, iceland: { icelandic: 100 },
  poland: { pl: 100 }, czechia: { czech: 100 }, slovakia: { czech: 100 }, hungary: { hungarian: 100 },
  croatia: { balkan: 100 }, serbia: { balkan: 100 }, slovenia: { balkan: 100 }, bosnia: { balkan: 100 }, northMacedonia: { balkan: 65, albanian: 35 },
  albania: { albanian: 100 }, kosovo: { albanian: 100 },
  greece: { greek: 100 }, romania: { romanian: 100 }, russia: { slavic: 100 }, ukraine: { slavic: 100 }, turkey: { turkish: 100 },
  iran: { persian: 100 }, japan: { japanese: 100 }, southKorea: { korean: 100 },
};

/** Mögliche zweite Nationalität, wenn der Name aus einem anderen Sprachraum stammt als üblich. */
export const HERITAGE: Partial<Record<NamePoolKey, readonly string[]>> = {
  turkish: ['turkey'], albanian: ['kosovo', 'albania'], balkan: ['croatia', 'serbia', 'bosnia'], pl: ['poland'], westafrican: ['senegal', 'ivoryCoast', 'mali'], anglowest: ['nigeria', 'ghana'],
  arabic: ['morocco', 'algeria'], centralafrican: ['drCongo', 'cameroon'], pt: ['portugal'], it: ['italy'], latam: ['colombia', 'argentina', 'ecuador'], greek: ['greece'],
};
export const HERITAGE_CHANCE = 0.6;
