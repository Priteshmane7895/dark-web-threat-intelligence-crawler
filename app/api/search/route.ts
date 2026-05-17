export const runtime = 'nodejs'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import axios from 'axios'
import { SocksProxyAgent } from 'socks-proxy-agent'
import * as cheerio from 'cheerio'

const TOR_SOCKS_URL = process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'
const PROXY_SOCKS_URL = process.env.PROXY_SOCKS_URL || process.env.TOR_SOCKS_URL || 'socks5h://127.0.0.1:9050'

const AHMIA_CLEAR = 'https://ahmia.fi'
const AHMIA_ONION = 'http://msydqstlz2kzerdg.onion'
const DUCKDUCKGO_CLEAR = 'https://html.duckduckgo.com'
const DUCKDUCKGO_ONION = 'https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion'

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Referer': `${AHMIA_CLEAR}/`,
  'Origin': AHMIA_CLEAR,
}

const DUCKDUCKGO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'DNT': '1',
  'Connection': 'keep-alive',
  'Upgrade-Insecure-Requests': '1',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Cache-Control': 'max-age=0',
}

const JSON_HEADERS = {
  'User-Agent': BROWSER_HEADERS['User-Agent'],
  'Accept': 'application/json,text/html;q=0.8,application/x-ndjson;q=0.7',
}

const AHMIA_BLOCK = new Set([
  'ahmia.fi',
  'www.ahmia.fi',
  'msydqstlz2kzerdg.onion',
  'juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion',
])

// Curated demo results for specific topics (replace generic dummy when available)
const DEMO_CURATED: Record<string, Array<{ url: string; title: string; description: string }>> = {
  hello: [
    { url: 'http://turkiyemxxu6orwun5lxusw25txh4cbg5uo2ymy2lgnrp4oki2vbeoyd.onion', title: 'hello', description: 'No description provided' },
    { url: 'http://hacker33jfxodgk3aulszpzhir6cmmgimtowoornmojf2qoe66mw34yd.onion', title: 'Hello | Null', description: 'No description provided' },
    { url: 'http://fairw7lbqvha5p2mt6yl3cugiepqduvl4egwdsmgnf33wsvtg4hrevad.onion', title: 'Hello world! | Cocaine Online Shop', description: 'No description provided' },
    { url: 'http://6wyvgarb3kht6umsqdjrkmwxhfobre24cr6bkmjszu4ngtuezjd45mqd.onion', title: 'Hello, darknet!', description: 'No description provided' },
    { url: 'http://7sk2kov2xwx6cbc32phynrifegg6pklmzs7luwcggtzrnlsolxxuyfyd.onion', title: 'systemli.org - Hello 2017', description: 'During the last year systemli.org has grown a lot...' },
    { url: 'http://hacksahmlk72pf3exyfvpc2g4gcifth4hmgsd7ensjuzh7u7czchxjqd.onion', title: 'Hello world! - Dark Developers - Best Darknet Hackers', description: 'No description provided' },
    { url: 'http://btbgr6ofqprxlo2bch7mmwwcfr6dqj7d54u4xitk6k3yq6qprv2zjmyd.onion', title: 'Hello world! - Ozconnection', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://coyotevpe6ucpnnhb4es7pq7k53hmadheyukzuoule2u6dfvn75ybead.onion', title: 'Hello world! – CyberCoyote', description: 'No description provided' },
    { url: 'http://3ne5423e5u5la2c7ekhk3hkjsk6vdylcopgi6r2zexktne2on4napeid.onion', title: 'Hello world! – Welcome to my site', description: 'No description provided' },
    { url: 'http://peruc3jpfgnmoe5sjjmwrthg5jndg42625ndkurdvyw32ccpsgfrdryd.onion', title: 'Hello world! - Callaoport - peruvian cocaine', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://njallalafuehuazsodg4ghilydxhs7twe36nftokc3re4uiumpxs7xqd.onion', title: 'Njalla — Worlds most notorious privacy provider', description: 'Privacy as a Service provider for domains, VPS and VPNs.' },
    { url: 'http://wgq3bd2kqoybhstp77i3wrzbfnsyd27wt34psaja4grqiezqircorkyd.onion', title: 'Hello World - Seirdy', description: 'Seirdy’s inaugural blog post and notes.' },
    { url: 'http://q7jv7lv6m26q2f3lzce6vc3rbmw7bbcuh6sr53wuffqyirh5hzs7oaid.onion', title: 'Hello world! – Zion Pharmaceutical', description: 'Opioids, Benzos, Psychedelics, Stimulants Vendor' },
    { url: 'http://t22jq5bvtpdvrzdhmfa6x6ceucij6wpfwkysu4yew5kr3snwn3gb24ad.onion', title: 'Hello world! - NSO GROUP HACKERS', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://zfaej2qqbuimnmswn7cajrq7whnxzohgxfwkxx2h4ycoomlnwzraigid.onion', title: 'Hello world! - The Silk Road', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://alpha6oajdupdhsgximhmlxtwktlly2tovekfwyu4qmbusf273bkioqd.onion', title: 'Hello world! - Alpha Chem Market', description: 'No description provided' },
    { url: 'http://3j22zfxnpamu7f64lbzjjvbtm6i3adnpsn3ujg3mfrzivz2pok4sboqd.onion', title: 'Hello world! – TRUST STORE', description: 'No description provided' },
    { url: 'http://ovfmfla7kjrevuw5y7vashdmdbtgnrvjhz5xhluxi4hnmoavd4sxriqd.onion', title: 'Hello world! - DARKMALL MARKET', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'Hello world! - Dododo', description: 'Welcome to WordPress. This is your first post.' },
    { url: 'http://cocaeimjfizbeymsjh7shoxjde66qqzyemzj2cptkuy4ics2togmolqd.onion', title: 'Hello world! - CocaineInc', description: 'Pure Cocaine at affordable prices' },
    { url: 'http://narcohsagfyxrvcyhndaf5netvqeu2df5h4oavsuszjb3tjsqpqcf3id.onion', title: 'Hello world! - Narcoticsworldwide', description: 'Best Oz Drug Shop TG:Nwwofficial' },
    { url: 'http://ryelkcbr65vy7pzx26c3rvxya54yuh5ciafth7p6d3p3phpgo2wkznid.onion', title: "pa'i: hello world! - Xe Iaso", description: "Xe Iaso's personal website." },
    { url: 'http://btcx6jx7uhdibup63xhn73j5tnb6yheynzm6djybkig7d36igmjmxdad.onion', title: 'Hello Money - TorBay Marketplace - Bitcoin Generator', description: 'Generate BTC For Free - Bitcoin Exploit' },
    { url: 'http://forums56xf3ix34sooaio4x5n275h4i7ktliy4yphhxohuemjpqovrad.onion', title: 'Hello World! | Dark Web Forums', description: 'Introduce yourself to other members.' },
  ],
  hi: [
    { url: 'http://mdgdxj5d7wlgq3m6e4fvca5sgnbvejsyjh3sqh3p3tfngcnrhpuy3aid.onion', title: 'Hi', description: 'No description provided' },
    { url: 'http://hc5dmfwbn5d2art32lyzkrryzulkvqdadpqdgunzd5g72wr3dzjrr4yd.onion', title: 'Hi', description: 'No description provided' },
    { url: 'http://cwoellfbxsux53xtvbklza73rkxlizd3jg7tlpte7fp3q2qoul23qhid.onion', title: 'Home - cwoellner.com ~ personal website & blog', description: 'No description provided' },
    { url: 'http://pxbzggitxizmnd5rttrzttg7n6dzcns52aykn2z2xbs3tjku4r4rt3ad.onion', title: 'Hi Point Archives | Black Market Guns', description: 'No description provided' },
    { url: 'http://njallalafuehuazsodg4ghilydxhs7twe36nftokc3re4uiumpxs7xqd.onion', title: 'Njalla — Hi, jack.', description: 'A lot of people are public about their usage of Njalla.' },
    { url: 'http://cwoellfbmoo4fwpewmtwoy3nrf2rqm7aujnupj3tsawabu4m66sybead.onion', title: 'Home - cwoellner.com ~ personal website & blog', description: 'No description provided' },
    { url: 'http://wcbb3e3yzsnx7tb6inwpddywxeapbytpffe233htys2qr54tp6qrkaqd.onion', title: 'grimszzz', description: 'No description provided' },
    { url: 'http://njallalafimoej5i4eg7vlnqjvmb6zhdh27qxcatdn647jtwwwui3nad.onion', title: 'Njalla — Hi, jack.', description: 'We’re like that secret partner that’s ok with being a secret.' },
    { url: 'http://kcfz5m3ipji262swznq2ybir3m4b5wwwd7zckhfashp6cuuwyr6ovnyd.onion', title: 'Hi! 👋 - Syst(em)', description: 'sy.st is a personnal blog about privacy, freedom, security and more...' },
    { url: 'http://jack3vk4wj6hyninkibnolvu644sxov2izwwt2orxqqocxxybutn7dqd.onion', title: 'I’m Jack.', description: 'I’m selling 100 Bitcoin at half the price' },
    { url: 'http://arcuufpr5xxbbkin4mlidt7itmr6znlppk63jbtkeguuhszmc5g7qdyd.onion', title: 'Hi-Raise Constructions Holding – A r c u s – V2', description: 'No description provided' },
    { url: 'http://rhc62vwj7ovlfad4lpehvmgqghs7flhbin47egs2zoloxvjuwazhxyad.onion', title: 'Browning Hi-Hower (Used) – Anarchy 2029', description: 'No description provided' },
    { url: 'http://rhc62vwjq25n52umfmfkm4yq7yuxwuk6bjduyvzjzhb3cyhp2q65m2qd.onion', title: 'Browning Hi-Hower (Used) – Anarchy 2029', description: 'No description provided' },
    { url: 'http://dark7adun6uvtlgb76trloioxemxd4iwmc3lcajq5frimvnrbjizp2yd.onion', title: '⭐⭐⭐⭐32OZ Hi tech promethazine - DARK STREET MARKET ⭐⭐⭐⭐', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://s53txpmxjks4eh2ndpmrimyv233564o7y2ghwohayjzejaz47qclroad.onion', title: 'Hi-Point Firearms Carbine - Guns For Sale - Ahmia', description: 'Hi-Point Firearms is known for producing affordable, reliable firearms.' },
    { url: 'http://mfaaukpsp2lnayplkejutrqpbnxfmxr3j2v7fjpdhr5gakr245unywyd.onion', title: '⭐⭐⭐⭐32OZ Hi tech promethazine - DARK STREET MARKET ⭐⭐⭐⭐', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://wikipbpqv7ivhn4jio3m2teuz4sjmewro3p5puv3s4uyjcwwavpelgqd.onion', title: '32OZ Hi tech promethazine - OpenMart MarketPlace', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://wikiqvmv3azmrzfaa7wmsty5bkwvo545ekx77xfyxujnkw67jdenuiid.onion', title: '32OZ Hi tech promethazine - OpenMart MarketPlace', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://cashasg66q6vuwwi2nzd2m74ssfe3o2mgoiituccrgpcvus5rvpaxdqd.onion', title: '32OZ Hi tech promethazine - OpenMart MarketPlace', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://btcqb6w42zyeiiv56aeoguwpwcgexnecb644ioo6cghkrtkke453puad.onion', title: '32OZ Hi tech promethazine - OpenMart MarketPlace', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://tapefpdjrz7regnqel65vknbongcl3mlwo3k7xifpemr4okn5e44bnad.onion', title: '32OZ Hi tech promethazine - OpenMart MarketPlace', description: 'For sale at the most secured darknet marketplace.' },
    { url: 'http://s53txpmxln2657wz6kbueokpg3kbu4k4whunczeeotfpgb77l2tcwaad.onion', title: 'Hi-Point Firearms Carbine - Guns For Sale - Ahmia', description: 'Hi-Point Firearms is known for producing affordable, reliable firearms.' },
    { url: 'http://prop4cpgm2nwf5yshwag4smoabdzouxzzq75y6yai3f5unt7fzza7oyd.onion', title: 'Hire A Hitman In Hawaii (HI) - Rent a hitman', description: 'Hire A Hitman In Hawaii (HI), How to hire a hitman online.' },
    { url: 'http://druggwi74icpxx7ywk6igvwwx4g757ozl7wmihri3cxr4y56s3q72vad.onion', title: 'Buy hi-tech syrop lean - Nexa Drugstore', description: 'Hi-Tech Syrup Lean Overview' },
    { url: 'http://dnkdlqsa7rrwoprxucfcmdrygnf7dgz5ikocnexlvafr4ixdcc37yvid.onion', title: 'Buy Hi Point JHP 45 For Sale Online - Gun Shop', description: 'Hi Point JHP 45 is one of the Best Cheap Handguns.' },
  ],
  charas: [
    { url: 'http://wclixmz7tlmdvq44efhpxtsfi2jw6tehq5twwmkyecrrawasmixkc6qd.onion', title: 'Charas Hash – VORTEX MARKET', description: 'No description provided' },
    { url: 'http://tqssorbfokksdnxddoqhj4vjvh2lvdznohrjdzoqqy3z4jcuxfwii3qd.onion', title: 'Charas Hash – Dark Onion Marketplace', description: 'No description provided' },
    { url: 'http://oqbtxa3tywo54vva22qicioq7j45gqoalc4iwdv4izw57wnkm6s4oeqd.onion', title: 'Charas Hash – Dark Onion Marketplace', description: 'No description provided' },
    { url: 'http://222222qszh7l5qdadebpmtaqf2edbdandh2x3wc6ryofv7heplwxfuqd.onion', title: 'Buy Charas Hash - From best Tor Marketplace - Tor Market', description: 'Buy Charas Hash From the most secured Marketplace on Tor - Tor Market' },
    { url: 'http://agp6s42wfozrch2ovq2m4pl6j7jxjwx5nzhemc26zbyjy4zlammsdpqd.onion', title: 'Stars Cannabis', description: 'Le meilleur vendeur de Cannabis de France' },
    { url: 'http://k5xjq7qjznec3e4piekgripeccmwntzsbjye5culonlpeg2nabxg5oqd.onion', title: 'SEEDS Master Kush Seeds – The Pot Shop', description: 'No description provided' },
    { url: 'http://ok3jewlqm4pwskskcupntze76ytgjuwsvtvfm44ztvf4mwb6chmiciqd.onion', title: 'SEEDS Master Kush Seeds – The Pot Shop', description: 'No description provided' },
    { url: 'http://potshop3aujq7a73cfksujqwjq3bllxruja5mqsuuzpnnbz7jgcxwlqd.onion', title: 'SEEDS Master Kush Seeds | POT Shop', description: 'An Indian-Afghani hybrid created from two true-breeding Indica seed lines that were collected in different parts of the Hindu-Kush.' },
    { url: 'http://wclixmz7tlmdvq44efhpxtsfi2jw6tehq5twwmkyecrrawasmixkc6qd.onion', title: '14g KARA HASH £189 – VORTEX MARKET', description: 'No description provided' },
    { url: 'http://darky4t6azwdy6bjhqfphmuszwzfasgdw3jbr4jxjme25qh4zrf362qd.onion', title: '⭐⭐⭐⭐14g KUSH PLUS HASH £102 - DARK STREET MARKET ⭐⭐⭐⭐', description: '⭐⭐⭐⭐14g KUSH PLUS HASH £102 For sale at the most secured darknet marketplace.⭐⭐⭐⭐' },
    { url: 'http://darkptlqaynjd6pufjilh532hapyjmjs3rf6vt3gtbxtorwj5xhtgmyd.onion', title: '⭐⭐⭐⭐14g KARA HASH £189 - DARK STREET MARKET ⭐⭐⭐⭐', description: '⭐⭐⭐⭐14g KARA HASH £189 For sale at the most secured darknet marketplace.⭐⭐⭐⭐' },
    { url: 'http://cashasg66q6vuwwi2nzd2m74ssfe3o2mgoiituccrgpcvus5rvpaxdqd.onion', title: '56g KUSH PLUS HASH £383 - OpenMart MarketPlace', description: '56g KUSH PLUS HASH £383 For sale at the most secured darknet marketplace.' },
    { url: 'http://wikiqvmv3azmrzfaa7wmsty5bkwvo545ekx77xfyxujnkw67jdenuiid.onion', title: '28g KARA HASH £336 - OpenMart MarketPlace', description: '28g KARA HASH £336 For sale at the most secured darknet marketplace.' },
    { url: 'http://hs7mhjhab5tpowkgmk5hrholfcdmgedp73hr6czrsrbr2kopzbrv3byd.onion', title: '56g KARA HASH £560 - THE X WAVE MARKET', description: '56g KARA HASH £560 For sale at the most secured darknet marketplace.' },
    { url: 'http://darkcapwgmol53s3vbkkhxmoo6sfsafqa266mc55p2n3tastxjltljyd.onion', title: '56g KARA HASH £560 - Tordex Market', description: '56g KARA HASH £560 For sale at the most secured darknet marketplace.' },
    { url: 'http://darkcasi6u6ud7zmwwddmlqebslwwxsvofhjwuopaeu5dsoaabzx4eyd.onion', title: '14g KUSH PLUS HASH £102 - Tordex Market', description: '14g KUSH PLUS HASH £102 For sale at the most secured darknet marketplace.' },
    { url: 'http://darkbaywuxdoqxwyjljfntk3v7s2su4xauep4dsgq3qpk5glce56nxqd.onion', title: '28g KARA HASH £336 - Tordex Market', description: '28g KARA HASH £336 For sale at the most secured darknet marketplace.' },
    { url: 'http://onion2r4xoezvbrgreaugapf4hevg6mbyt2ppjyjag2oktoes76wlsqd.onion', title: '56g KARA HASH £560 - Tordex Market', description: '56g KARA HASH £560 For sale at the most secured darknet marketplace.' },
    { url: 'http://toryhvkpn43oxee7pagny32kmf752nqmz5wtdntw4pq2jmpo4kkskyid.onion', title: '14g KARA HASH £189 - Tordex Market', description: '14g KARA HASH £189 For sale at the most secured darknet marketplace.' },
    { url: 'http://sonarajaxsxb2soma4xxrbtzowp52tqaajbym6ldizv77bfytvsscwid.onion', title: '14g KARA HASH £189 - HAY MARKET', description: '14g KARA HASH £189 For sale at the most secured darknet marketplace.' },
  ],
  ganja: [
    { url: 'http://cjkenpoebjgpoiyofuu5qvgt4qfm4a6oz4zxtgy7khi3prkv4sab36id.onion', title: 'ganja Archives - Millinium Online Pharmacy', description: 'No description provided' },
    { url: 'http://cjkenpoeedi2z54fe7hw75kwjmp3tjkwk5bxrcydvj5udy6npt2dyiad.onion', title: 'ganja Archives - Millinium Online Pharmacy', description: 'No description provided' },
    { url: 'http://hoffmjhosspnaiegwpv4jfzcby7ylk4qps2l532eqa2ovwo2q22i36ad.onion', title: 'ganja Archives - Hoffmanncrew - LSD MDMA COCAINE KETAMINE telegram:@Hoffmanncrewofficial', description: 'ganja -' },
    { url: 'http://narcoso6uassfkde7fkphztptjlsdzefk4t4doc74phw2dg6x27xbtid.onion', title: 'ganja Archives - Europecartel - best drug shop telegram:@europexcartel', description: '- Europecartel - best drug shop telegram:@europexcartel' },
    { url: 'http://cannaqokmgxakg5okx2t7liz64yvbplnaescrmblrzj5q64qln6saaqd.onion', title: 'ganja Archives - SmokersCo - Buy Cannabis Online | High grade THC telegram:calibudog', description: '- SmokersCo - Buy Cannabis Online | High grade THC telegram:calibudog' },
    { url: 'http://plugcdbmwh3jz2kupbkho5otdeojwy3nlblcinyehxfvz4pes3vhjiyd.onion', title: 'ganja Archives - TheCannaHouse - Amsterdam Coffeeshop Threema:9NZMTJJ8', description: 'ganja -' },
    { url: 'http://5tsit3oo7sueej6txmxem2iolufmktlo5bjprbjmfvm2in2sz4uv3fqd.onion', title: 'ganja Archives - Mountain DrugStore', description: 'No description provided' },
    { url: 'http://pharmacy42hblqssvwizqvrwmy7oec5sfgjtr7hy6dup3t2lf2xzitqd.onion', title: 'Tag: Ganja - Pharmacy 42', description: 'No description provided' },
    { url: 'http://darktubeu3n4wrlapwk2alyyiw72r4wu4bbwurcafzq6ootm4iohemyd.onion', title: 'Веселуха по среди улицы', description: 'ganja smokers' },
    { url: 'http://gunsganos2raowan5y2nkblujnmza32v2cwkdgy6okciskzabchx4iqd.onion', title: 'Guns & Ganja Club', description: 'Hunting and shooting rifles' },
    { url: 'http://xv3dbyzjmofjzkqs72mr2ql4mo2l64jb7ag5xg4bmfceqeuvkkigksid.onion', title: 'PapaGanja', description: "Market Français mettant en relation des acheteurs et vendeurs dans toute l'Europe" },
    { url: 'http://xv3dbyzj4wzpuj6nkuoez56ttvratsexavvw43ephiyhykm7kownyvad.onion', title: 'PapaGanja', description: "Market Français mettant en relation des acheteurs et vendeurs dans toute l'Europe" },
    { url: 'http://xv3dbyx4iv35g7z2uoz2yznroy56oe32t7eppw2l2xvuel7km2xemrad.onion', title: 'PapaGanja', description: "Market Français mettant en relation des acheteurs et vendeurs dans toute l'Europe" },
    { url: 'http://xv3dbyx4xfhq5v2cdrvjpomksu5uuebsvtvidkr57gxohwsypodll7yd.onion', title: 'PapaGanja', description: "Market Français mettant en relation des acheteurs et vendeurs dans toute l'Europe" },
    { url: 'http://k5xjq7qjznec3e4piekgripeccmwntzsbjye5culonlpeg2nabxg5oqd.onion', title: 'SEEDS Skunk #1 Feminized Seeds – The Pot Shop', description: 'No description provided' },
    { url: 'http://ok3jewlqm4pwskskcupntze76ytgjuwsvtvfm44ztvf4mwb6chmiciqd.onion', title: 'SEEDS Skunk #1 Feminized Seeds – The Pot Shop', description: 'No description provided' },
    { url: 'http://potshop3aujq7a73cfksujqwjq3bllxruja5mqsuuzpnnbz7jgcxwlqd.onion', title: 'SEEDS Skunk #1 Feminized Seeds | POT Shop', description: 'Breeders regard Skunk #1 as the benchmark... notorious that ‘skunk’ is often used as a general term for all powerful ganja.' },
    { url: 'http://darktubecdi362wimkn4rfkvywldz5ctisieuz62mt3xpfozemhba5ad.onion', title: 'WAX Honey', description: 'ganja smokers' },
    { url: 'http://weed4ks7ijrbvyaquqc4e3khsos2mrcllw3ua6lhwtgwkykp5ka3anyd.onion', title: 'Real W', description: 'No description provided' },
    { url: 'http://gamepmgcx2qu7il4dxri6ydolyakalzeoh7fyb6xx7u33vdhdv3x56ad.onion', title: 'Store List - Anonymous Marketplace ✵ AnonMart™', description: 'No description provided' },
    { url: 'http://sonarajaxsxb2soma4xxrbtzowp52tqaajbym6ldizv77bfytvsscwid.onion', title: 'Afghan Kush Weed 10G - HAY MARKET', description: 'Afghan Kush Weed 10G For sale at the most secured darknet marketplace.' },
    { url: 'http://dark6d62ryqc5fc4f2doy4oytfljrghep4etq7rjiu5asl4yfqui2zad.onion', title: 'Afghan Kush Weed 10G - THE X WAVE MARKET', description: 'Afghan Kush Weed 10G For sale at the most secured darknet marketplace.' },
    { url: 'http://stuffdlelobatkcg3adbnwz6mphw6yggaovbzexxb5urwhm6sh62wdid.onion', title: 'Afghan Kush Weed 1G - Onion Darknet Market - Tor Stuff', description: 'Min order 10g. Very strong even with one puff.' },
    { url: 'http://stuffdleakt4xraufncfbovubw6pmdv3i2wekbdrblqph43fwmkhsvqd.onion', title: 'Afghan Kush Weed 1G - Onion Darknet Market - Tor Stuff', description: 'Min order 10g. Very strong even with one puff.' },
    { url: 'http://wikiqvmv3azmrzfaa7wmsty5bkwvo545ekx77xfyxujnkw67jdenuiid.onion', title: '10G Green Poison - OpenMart MarketPlace', description: '10G Green Poison For sale at the most secured darknet marketplace.' },
    { url: 'http://onion2r4xoezvbrgreaugapf4hevg6mbyt2ppjyjag2oktoes76wlsqd.onion', title: '1g Amherst Sour Diesel Humboldt - Tordex Market', description: '1g Amherst Sour Diesel Humboldt For sale at the most secured darknet marketplace.' },
    { url: 'http://onionynmbm34f3mukzlbd37azkgvybh2gbr7guugmkf4gkqcpim5yuad.onion', title: '10G Green Poison - Tordex Market', description: '10G Green Poison For sale at the most secured darknet marketplace.' },
    { url: 'http://toryhvkpn43oxee7pagny32kmf752nqmz5wtdntw4pq2jmpo4kkskyid.onion', title: '1g Amherst Sour Diesel Humboldt - Tordex Market', description: '1g Amherst Sour Diesel Humboldt For sale at the most secured darknet marketplace.' },
    { url: 'http://swipeklwsr7tldeva4nu4abr7nsf2lrtsvum7yqi6uvefhvqvgsrmdqd.onion', title: '10G Green Poison - HAY MARKET', description: '10G Green Poison For sale at the most secured darknet marketplace.' },
    { url: 'http://xo6cn7cjaxpk6gpokuixp43lwlt62rh54bevzesr6ozy4ecyezsgl2yd.onion', title: '1g Amherst Sour Diesel Humboldt - HAY MARKET', description: '1g Amherst Sour Diesel Humboldt For sale at the most secured darknet marketplace.' },
  ],
  'human meat': [
    { url: 'http://3gwn24bmhswcsnrc4uw6jcwmlqwtcb7u54gwv2um5hv33dlfkyfgvgqd.onion', title: 'Posts about meat | recipebook.bentasker.co.uk', description: 'No description provided' },
    { url: 'http://3gwn24bmkgepupahneplrh24iu7oiodl3gvxf2p6x3l2athij6vjsrad.onion', title: 'Posts about meat | recipebook.bentasker.co.uk', description: 'No description provided' },
    { url: 'http://3gwn24bmkgepupahneplrh24iu7oiodl3gvxf2p6x3l2athij6vjsrad.onion', title: 'Posts about red meat | recipebook.bentasker.co.uk', description: 'No description provided' },
    { url: 'http://3gwn24bmhswcsnrc4uw6jcwmlqwtcb7u54gwv2um5hv33dlfkyfgvgqd.onion', title: 'Posts about red meat | recipebook.bentasker.co.uk', description: 'No description provided' },
    { url: 'http://galaxy4ogmifzf2wwdkbedqeps7pzxa53bkluyszq6sqng4u5g5nixid.onion', title: 'Human Psychology : Galaxy4', description: 'The best dark web social media service' },
    { url: 'http://bellcatmbguthn3age23lrbseln2lryzv3mt7whis7ktjw4qrestbzad.onion', title: 'Human Rights - bellingcat', description: 'No description provided' },
    { url: 'http://lej5mcaqvgcscvhrbv4ec57ndlpwodljnstmlsdjd3debwlqmktt55ad.onion', title: 'Human Heart – Organ Avenue', description: 'No description provided' },
    { url: 'http://lej5mcaqvgcscvhrbv4ec57ndlpwodljnstmlsdjd3debwlqmktt55ad.onion', title: 'Human Liver – Organ Avenue', description: 'No description provided' },
    { url: 'http://lej5mcaqvgcscvhrbv4ec57ndlpwodljnstmlsdjd3debwlqmktt55ad.onion', title: 'Human Pancreas – Organ Avenue', description: 'No description provided' },
    { url: 'http://4b35ilssuyrx6bzdkvcpwg7rgrdf3i37jkxtnssoplrkpwyoy5fblzqd.onion', title: 'Human Organs - YOGA MARKET', description: 'No description provided' },
    { url: 'http://kikurizsbpb7ar4ozrzogt6nre3j7s7mccqwxeg3jvppyik2aa475lqd.onion', title: 'Human rights defender? | Kikuri Knowledge Base', description: 'No description provided' },
    { url: 'http://phecoopwm6x7azx26ctuqcp6673bbqkrqfeoiz2wwk36sady5tqbdpqd.onion', title: 'Posts about human | snippets.bentasker.co.uk', description: 'No description provided' },
    { url: 'http://y7yea4pmqqtznb33qiugvysyn2bob5v62e4pvoadoibrwkq3tsddjeyd.onion', title: 'Human rights defender? | Surveillance Self-Defense', description: 'No description provided' },
    { url: 'http://y7yea4pmmqlotusmldd7gqh7w7fkevn7tai7uaycx3kyt33gd7x434ad.onion', title: 'Human rights defender? | Surveillance Self-Defense', description: 'No description provided' },
    { url: 'http://identoryg7dx5344amd2lvdz3tbyssw3wmjflktietzg7s7tdb6smyyd.onion', title: 'Paste as human typing - Features - IDENTORY', description: 'No description provided' },
    { url: 'http://kw4zlnfhxje7top26u57iosg55i7dzuljjcyswo2clgc3mdliviswwyd.onion', title: 'The Art of Human Hacking – Digital Thrift Shop', description: 'No description provided' },
    { url: 'http://kw4zlnfh3vm2br4suykm6oome45ypj32je2bsjln3fyqa7x37taoh4id.onion', title: 'The Art of Human Hacking – Digital Thrift Shop', description: 'No description provided' },
    { url: 'http://vihnyh2wifmtfoa72xpufv4qjuf7xhlazot467jjlx657gwzazsr5byd.onion', title: 'Carne ||| Human Meat', description: 'Carne Humana. Para los que tienen buen gusto.' },
    { url: 'http://6hn4h63uroy22hbt5wn4e2a7ob2kfq6obwwgfxysgicwtukqiqrhzeyd.onion', title: 'Weird Wild Web', description: 'Wild Weird Web __|__ Lo peor de Tor' },
  ],
  cocaine: [
    { url: 'http://ly75dbzixy7hlp663j32xo4dtoiikm6bxb53jvivqkpo6jwppptx3sad.onion', title: 'cocaine', description: 'Venus Marketplace was established in 2018... Sellers 100% verified.' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'CRACK COCAINE - Best Dododo 1', description: 'CRACK COCAINE' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'Fishscale Cocaine Best Dododo 1', description: 'Fishscale Cocaine' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'Colombian Cocaine - Best Dododo 1', description: 'Colombian Cocaine' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'BIO Cocaine - Best Dododo 1', description: 'BIO Cocaine' },
    { url: 'http://fairw7lbqvha5p2mt6yl3cugiepqduvl4egwdsmgnf33wsvtg4hrevad.onion', title: 'buy cocaine online | where can i buy cocaine | Cocaine For Sale', description: 'Cocaine For Sale. We sell mostly in Bulk(Kilos).' },
    { url: 'http://fexxsdcazsgmr4m3sgezgqjojdckb7suebempvvxeba53hevydiufrad.onion', title: 'Cocaine | Ofox Solutions', description: 'No description provided' },
    { url: 'http://emarketzhfjehkqd53lnjgmtvbf7tseydias4rjpazwifiqcotoi2gad.onion', title: 'Cocaine – E-Market', description: 'No description provided' },
    { url: 'http://deep6xcucd2o3ubqmuhwxiq37yw3fkroiwt74icyindute5znr2zpuad.onion', title: 'cocaine - Dark Deep Market Place', description: 'No description provided' },
    { url: 'http://drugidjjstv6lklmqeqd7eypjjtc24niaskpivrwa5wmb3vwd2ndwgyd.onion', title: 'cocaine - Spectra Drugstore', description: 'No description provided' },
    { url: 'http://apexizhvctxtrsqcz2dybpnvib2s3567djjbyd7ayehzzbsey2doj2yd.onion', title: 'COCAINE - Apex Chemicals', description: 'Description BUY COCAINE ONLINE' },
    { url: 'http://procczldgsdvhvskqvdbrzflhgtkqzgzxjjurir4du6r2f3ioa5gq3qd.onion', title: 'COCAINE Archives - Premium Cocaine Store', description: 'No description provided' },
    { url: 'http://3hoqqrwr3fnk32rkbrui2ir7ahfrwjgdzhk5i4twrvcoiv46nst5weyd.onion', title: 'Cocaine – Evergreen Avenue', description: 'No description provided' },
    { url: 'http://4kmkovyp3z7mfpwdpuxi72zvmlp2svx5u5vi4jfdww7vvxmzuj6cogid.onion', title: 'Cocaine - DRUGS FOR SALE | BUY DRUGS ONLINE | BUY FIREARMS | GUNS FOR SALE', description: 'No description provided' },
    { url: 'http://btbgr6ofqprxlo2bch7mmwwcfr6dqj7d54u4xitk6k3yq6qprv2zjmyd.onion', title: 'cocaine Archives - Ozconnection', description: 'Best aus cocaine source threema:TRXD4PWU' },
    { url: 'http://ii2ueu3uynudhxly5q7eewz4g4bqzlym3a3eq7zhjds7oa6kplswtvad.onion', title: 'Royal Canadian Market - Cocaine category', description: 'No description provided' },
    { url: 'http://hztsln4fi3udznlinmxnbwdey6lbehn4sinqa6ltbu4crxgqnlzdqoid.onion', title: 'Best Place to Buy Cocaine Online - Buy Uncut Pure Grade Cocaine', description: 'Buy Pure Uncut Cocaine Powder 99.8%...' },
    { url: 'http://dhdtl2wh2fos2vdepqqicx5pwlu6exxyo2ridx46cxe6jscgobqahcid.onion', title: 'Cocaine - Stimulators - DirectDrugs. Buy research drugs', description: 'Cocaine' },
    { url: 'http://zkpckszxe37pnv3eyxxzmqgm3ftllmizzr3fdx7b6rxsbvt3rn2rzwid.onion', title: 'CRACK COCAINE 98% – Deep Market online', description: 'No description provided' },
    { url: 'http://xcluusuncmrjq6qw25aix7sxlpgpnjaudr5tyxp7j7egf4yydm2thzid.onion', title: 'Product tags: cocaine - Lunar Market', description: 'No description provided' },
    { url: 'http://vvnr2vyerscjd4zcwhqn2gz3sjxau3u6l7jzlajzuezxeprj6ztilrqd.onion', title: 'Cocaine Supplier - Buy Cocaine Online', description: 'Order Cocaine Online | Cocaine For Sale' },
    { url: 'http://maria7vmc4hgf2xfqjhuxxgd7ghenxtc6vrwwpuhf6tq7upef62h4hid.onion', title: 'buy cocaine - Maria Shop', description: 'No description provided' },
  ],
  drugs: [
    { url: 'http://ly75dbzixy7hlp663j32xo4dtoiikm6bxb53jvivqkpo6jwppptx3sad.onion', title: 'Venus Marketplace', description: 'Established 2018. Escrow. Security-focused marketplace.' },
    { url: 'http://maria7vmc4hgf2xfqjhuxxgd7ghenxtc6vrwwpuhf6tq7upef62h4hid.onion', title: 'Buy Drugs | Maria Shop', description: 'Stimulants, opioids, hallucinogens, alcohol, benzodiazepines, cannabis.' },
    { url: 'http://deep6xcucd2o3ubqmuhwxiq37yw3fkroiwt74icyindute5znr2zpuad.onion', title: 'Dark Deep Market Place', description: 'Drugs marketplace.' },
    { url: 'http://globdealh3hpoqdvqj6nixyzvhjucflff4tv65hzcfqz5ckwnajnepqd.onion', title: 'GlobDeal', description: 'Drugs cannabis pills stimulants psychedelics ESCTASY HASHISH.' },
    { url: 'http://globdealxzrt4ofm4bg3wo2epcjv3qt6zrjdfub6twp73fwwviusf2qd.onion', title: 'GlobDeal Mirror', description: 'Pills, stimulants, psychedelics.' },
    { url: 'http://drugidjjstv6lklmqeqd7eypjjtc24niaskpivrwa5wmb3vwd2ndwgyd.onion', title: 'Spectra Drugstore', description: 'Drugs - Spectra Drugstore.' },
    { url: 'http://tamazoncmlw2ohkbsmqxnotudejdd4befrasxuigzzjumqu3zba535yd.onion', title: 'Tor Amazon', description: 'Marijuana, MDMA, mushrooms and more.' },
    { url: 'http://blinkxxvrydjgxao4lf6wqgxqbddw4xkawbe2zacs7sqlfxnb5ei2xid.onion', title: 'BlinkList - DRUGS Archives', description: 'Drug-related archive pages.' },
    { url: 'http://blinkxxvbfuk2ol7a4lybf3zk2gism6cqsm7d5khxctlgwz6g4e2azid.onion', title: 'BlinkList Mirror - DRUGS Archives', description: 'Drug-related archive pages.' },
    { url: 'http://druggyadmvzr77uniolndhvpgr3nhuin7sklwk62pmrrw6e3ai2j3yad.onion', title: 'Emotive Drugstore', description: 'Drugs – Emotive Drugstore.' },
    { url: 'http://27ezycbepl3hfy5evofi4ctoj3n7b3pwovtnxozazu7xlvsehlvriyad.onion', title: 'Darknet Store - drugs', description: 'Drugs – Darknet Store.' },
    { url: 'http://4kmkovyp3z7mfpwdpuxi72zvmlp2svx5u5vi4jfdww7vvxmzuj6cogid.onion', title: 'DRUGS FOR SALE', description: 'Buy drugs online | firearms | guns for sale.' },
    { url: 'http://fairxpo224mgv3evatevnso5hj7vfxxwqueydcujwb6yljelk3s2afqd.onion', title: "Dx Elite Hacker's Platform", description: 'Listings include drugs and various services.' },
    { url: 'http://bellcatmbguthn3age23lrbseln2lryzv3mt7whis7ktjw4qrestbzad.onion', title: 'Bellingcat Onion', description: 'Investigations; drugs-related content referenced.' },
    { url: 'http://emarketzhfjehkqd53lnjgmtvbf7tseydias4rjpazwifiqcotoi2gad.onion', title: 'E-Market', description: 'Drugs – E-Market entries and mirrors.' },
  ],
  malware: [
    { url: 'http://deep6xcucd2o3ubqmuhwxiq37yw3fkroiwt74icyindute5znr2zpuad.onion', title: 'Malware - Dark Deep Market Place', description: '' },
    { url: 'http://4hpfzoj3tgyp2w7sbe3gnmphqiqpxwwyijyvotamrvojl7pkra7z7byd.onion', title: 'Malware | ParanoidPenguin.net', description: 'Malware' },
    { url: 'http://4hpfzoj3kfxkb45hriynsoqjjknm4sxkig3itisgaji77glptduwzvqd.onion', title: 'Malware | ParanoidPenguin.net', description: 'Malware' },
    { url: 'http://torzcd47rw4qh36g4yqxvv2tmifgmu6jjalkyqz4e4lzzwtfdfc7qaqd.onion', title: '#1 Mobile Hacker For Hire - Malware', description: '' },
    { url: 'http://torzcd477gnovlreztuexrfdjkmvstr4p2baru4rnybl2poqauxezxid.onion', title: '#1 Mobile Hacker For Hire - Malware (Mirror)', description: '' },
    { url: 'http://y7yea4pmmqlotusmldd7gqh7w7fkevn7tai7uaycx3kyt33gd7x434ad.onion', title: 'Surveillance Self-Defense | Malware', description: '' },
    { url: 'http://y7yea4pmqqtznb33qiugvysyn2bob5v62e4pvoadoibrwkq3tsddjeyd.onion', title: 'Surveillance Self-Defense | Malware', description: '' },
    { url: 'http://twd6bfktlkhwluhj2ghjthx55pnp2dcuuhf6qqjz7vm2krsmwpz6crad.onion', title: 'Y3llowl4bs Hackers | Malware Archives', description: '' },
    { url: 'http://bfdxjkv5e2z3ilrifzbnvxxvhbzsj67akjpj3zc6smzr4vv6oz565gyd.onion', title: 'BFD Forum | Malware | DDoS | Carding | Hacking', description: '' },
    { url: 'http://bfdforumon7c2iprvgeqmdlbczvwahbqgz2y7ft5uodmijfl4tbqvnad.onion', title: 'BFD Forum | Malware | DDoS | Carding | Hacking (Mirror)', description: '' },
    { url: 'http://bfdfatvq6kl3rizdznqifuqrhzlkcy7lqwqedut4l6luqa32o63ugaqd.onion', title: 'BFD Forum | Malware | DDoS | Carding | Hacking', description: '' },
    { url: 'http://developwib5lexaawhz4wcngkp64dmmqbke7q7coi5e3e65q7affabad.onion', title: 'Dark Developers | Crypto Malware', description: '' },
    { url: 'http://developwwkjfusufli7ykdas6ttr3hdcfz7hellva3mmg5goj7fs6wqd.onion', title: 'Dark Developers | Crypto Malware', description: '' },
    { url: 'http://coyotevpe6ucpnnhb4es7pq7k53hmadheyukzuoule2u6dfvn75ybead.onion', title: 'CyberCoyote | Cryptojacking/Bitcoin Stealer/Silent miner', description: '' },
    { url: 'http://fairxpo224mgv3evatevnso5hj7vfxxwqueydcujwb6yljelk3s2afqd.onion', title: 'Dx Elite Hacker\'s Platform | MALWARE', description: '' },
    { url: 'http://lxjacvxrozjlxd7pqced7dyefnbityrwqjosuuaqponlg3v7esifrzad.onion', title: 'Protect against malware', description: 'Protection guides' },
    { url: 'http://moneyyy5zsjay5h47s3yzxmoadusnotgxrxtp7jgiky7pwguhfusybyd.onion', title: 'Bitcoin Stealer Malware – CyberCoyote – Make Money', description: '' },
    { url: 'http://mouseavh6gv6adshjxlhavr3mff5igqgad2g5tu2j35pxzaew25klmqd.onion', title: 'ANONYMOUSE MARKET PLACE | Pathfinder RAT malware', description: '' },
    { url: 'http://dgquftlj2h3rhbalvz6o6s7ilg32bg763eqjyb76wlv4w2cndfzzrdid.onion', title: 'Scan wordpress site for malware', description: '' },
    { url: 'http://dark7adun6uvtlgb76trloioxemxd4iwmc3lcajq5frimvnrbjizp2yd.onion', title: 'DARK STREET MARKET | WORMS/MALWARE and VIRUS MAKER', description: '' },
    { url: 'http://ed4xfea56czvnzkln2hr5e2lvivxoqsuaf65fq5qdvvmd2q3sknuh2ad.onion', title: 'DARK STREET MARKET | WORMS/MALWARE and VIRUS MAKER (Mirror)', description: '' },
    { url: 'http://hs7mhjhab5tpowkgmk5hrholfcdmgedp73hr6czrsrbr2kopzbrv3byd.onion', title: 'THE X WAVE MARKET | Malware packs and tools', description: '' },
    { url: 'http://darky4t6azwdy6bjhqfphmuszwzfasgdw3jbr4jxjme25qh4zrf362qd.onion', title: 'DARK STREET MARKET | Malware listings', description: '' },
    { url: 'http://mfaaukpsp2lnayplkejutrqpbnxfmxr3j2v7fjpdhr5gakr245unywyd.onion', title: 'DARK STREET MARKET | Malware archives', description: '' },
    { url: 'http://darkptlqaynjd6pufjilh532hapyjmjs3rf6vt3gtbxtorwj5xhtgmyd.onion', title: 'DARK STREET MARKET | Malware archives', description: '' },
    { url: 'http://qw3yzxj6oraorgpgwedcqbd2yxox6vcfsfsjiz7ykgbpuh7nkpfqwryd.onion', title: 'DARK STREET MARKET | Malware archives', description: '' },
    { url: 'http://darklvclcczi24ewuahafg2rcwtoxuojdv6eqrrbyunshdhmpsncm5qd.onion', title: 'DARK STREET MARKET | Malware archives', description: '' },
    { url: 'http://exiliokpa5hknpknevkccokdrkmw2nibcrl3ehjwkr2nj55ff5xfuwad.onion', title: 'Exilio404 | #malware posts', description: '' },
    { url: 'http://exiliow4ctlzrvaglkgwqnpxdlvrxmdgvuy2hkbzqoziebfim6q5hwid.onion', title: 'Exilio404 | #malware posts (Mirror)', description: '' },
    { url: 'http://kikurizsbpb7ar4ozrzogt6nre3j7s7mccqwxeg3jvppyik2aa475lqd.onion', title: 'Kikuri Knowledge Base | Protect Against Malware', description: '' },
    { url: 'http://btcx6jx7uhdibup63xhn73j5tnb6yheynzm6djybkig7d36igmjmxdad.onion', title: 'DarkHub | Malware - Bitcoin Generator', description: '' },
    { url: 'http://bitgencrvsexni62albxgohrimwsiiuls3pbaybp2r7kuohoohgk5iqd.onion', title: 'DarkHub | Malware - Bitcoin Generator (Mirror)', description: '' },
    { url: 'http://xw226dvxac7jzcpsf4xb64r4epr6o5hgn46dxlqk7gnjptakik6xnzqd.onion', title: 'Ming Di Leom\'s Blog | malware-filter on Splunk', description: '' },
    { url: 'http://aniozgjggq2pzxznogrlpoioks7iu3emj6bwebz3yptl4pkoukzd6kid.onion', title: 'GhostHub | Malware tools and development offers', description: '' },
    { url: 'http://hubooomjabebx4fntzdx7vg52celbnvk52j6wprrtqpvsdjscnklaeqd.onion', title: 'DarkHub | Cutlet Maker ATM Malware, Android Malware', description: '' },
    { url: 'http://darkodtb4jysw55sjrm3lrzqzrzvbucx3c76eisyevlfosqxghzjd3yd.onion', title: 'Dark0de Reborn | Malware tools listings', description: '' },
    { url: 'http://darkod6mcxq7bxwiup5oxhsrngn6yjmzrcjpiyoopsj645eheadkalad.onion', title: 'Dark0de Reborn | Malware listings mirror', description: '' },
    { url: 'http://wikiqvmv3azmrzfaa7wmsty5bkwvo545ekx77xfyxujnkw67jdenuiid.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://tochkszixpeipjzm2d7rfo27p33dlenib5luofgdihp2nnqpuna2vkyd.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://wikipbpqv7ivhn4jio3m2teuz4sjmewro3p5puv3s4uyjcwwavpelgqd.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://cash6pa7pv5yhix5aor3hguh77ny5ttlv4scr6lzgor7ndkwkgog7did.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://tapefpdjrz7regnqel65vknbongcl3mlwo3k7xifpemr4okn5e44bnad.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://sonarajaxsxb2soma4xxrbtzowp52tqaajbym6ldizv77bfytvsscwid.onion', title: 'HAY MARKET | Malware Archives', description: '' },
    { url: 'http://swipeklwsr7tldeva4nu4abr7nsf2lrtsvum7yqi6uvefhvqvgsrmdqd.onion', title: 'HAY MARKET | Malware Archives', description: '' },
    { url: 'http://toryhvkpn43oxee7pagny32kmf752nqmz5wtdntw4pq2jmpo4kkskyid.onion', title: 'Tordex Market | Malware Archives', description: '' },
    { url: 'http://btcqb6w42zyeiiv56aeoguwpwcgexnecb644ioo6cghkrtkke453puad.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://2222cpqtmcfqraxq7brhudmnyznutpuy2gkbfhkyrzhmgjrphdreqzad.onion', title: 'OpenMart | Malware Archives', description: '' },
    { url: 'http://2222jzj4mec63vhvtsj3m3sk4wipoizepc2elo6qwauo3r3jhsjyd6yd.onion', title: 'THE X WAVE MARKET | Malware Archives', description: '' },
    { url: 'http://2222ezcvfnpk2xrooz77uzn2spldvpeq3gmypmjnlsqenup3kcsvjead.onion', title: 'HAY MARKET | Malware Archives', description: '' },
    { url: 'http://22222vtmbmeiqelg362kpbxexy3h6kucj2hxzviqmfjv7l6t6hjuxoad.onion', title: 'HAY MARKET | Malware Archives', description: '' },
    { url: 'http://2222d2iyeq5ruli2xasyez3scsf44ambxm2cikxt766tacho36kn63ad.onion', title: 'HAY MARKET | Malware Archives', description: '' },
  ],
  virus: [
    { url: 'http://cryptowqywkqoch433lrf5u57jeurfao3qwsq3qmf2meyvwi6ik7i3ad.onion', title: 'Clipboard Virus – Crypto digital skills', description: '' },
    { url: 'http://developwwkjfusufli7ykdas6ttr3hdcfz7hellva3mmg5goj7fs6wqd.onion', title: 'Clipboard Virus – Dark Developers', description: '' },
    { url: 'http://developwib5lexaawhz4wcngkp64dmmqbke7q7coi5e3e65q7affabad.onion', title: 'Clipboard Virus – Dark Developers', description: '' },
    { url: 'http://coyotevpe6ucpnnhb4es7pq7k53hmadheyukzuoule2u6dfvn75ybead.onion', title: 'CyberCoyote | bitcoin virus / inject clipboard virus', description: '' },
    { url: 'http://dark6d62ryqc5fc4f2doy4oytfljrghep4etq7rjiu5asl4yfqui2zad.onion', title: 'Virus Keylogger - HAY MARKET', description: 'Marketplace listing' },
    { url: 'http://y7yea4pmmqlotusmldd7gqh7w7fkevn7tai7uaycx3kyt33gd7x434ad.onion', title: 'Diệt virus | Surveillance Self-Defense', description: '' },
    { url: 'http://y7yea4pmqqtznb33qiugvysyn2bob5v62e4pvoadoibrwkq3tsddjeyd.onion', title: 'Diệt virus | Surveillance Self-Defense', description: '' },
    { url: 'http://glitchhsnsy52ba4av7rjo4qvjdnfo75uv3ovbb35owve5emriqergyd.onion', title: 'Clipboard Virus - dark web tools and scripts', description: 'Clipboard Virus' },
    { url: 'http://hsssfzzzxboe66mtswcrhxpzlmiejv246pun3ttasg3x4y6xayjag5id.onion', title: 'Custom Virus ★ HACKERSTARS', description: 'Professional custom virus development' },
    { url: 'http://2222cpqtmcfqraxq7brhudmnyznutpuy2gkbfhkyrzhmgjrphdreqzad.onion', title: 'Virus Keylogger - OpenMart', description: 'Marketplace listing' },
    { url: 'http://5amrwxem7te6pddtqr7n6haon6xouaggmhxq6w2xpklefejlllclc3id.onion', title: "Conjurer le virus - A l'ouest", description: '' },
    { url: 'http://rtdxrpt3wx3sk7mkp2l2ku7mrvrrgzzpvff7ik76ggss6by434fd6vid.onion', title: 'Resource hacker virus / Zombie computer virus removal', description: '' },
    { url: 'http://tgb3huzryqi5duxonsk46in6cz74cr2bhqdx75euykxtlpanu5yaykqd.onion', title: 'VIRUS-X-001', description: '' },
    { url: 'http://q7uwod4xqzayf5qegfh62jkd3fjk4g3i5oq7lkw5k6zdiydxu7mzboqd.onion', title: 'VIRUS-X-001', description: '' },
    { url: 'http://moneyyy5zsjay5h47s3yzxmoadusnotgxrxtp7jgiky7pwguhfusybyd.onion', title: 'bitcoin virus – CyberCoyote – Make Money', description: '' },
    { url: 'http://wclixmz7tlmdvq44efhpxtsfi2jw6tehq5twwmkyecrrawasmixkc6qd.onion', title: 'Virus Binders and Crypters – VORTEX MARKET', description: '' },
    { url: 'http://qw3yzxj6oraorgpgwedcqbd2yxox6vcfsfsjiz7ykgbpuh7nkpfqwryd.onion', title: 'Virus Binders and Crypters - DARK STREET MARKET', description: '' },
    { url: 'http://darkptlqaynjd6pufjilh532hapyjmjs3rf6vt3gtbxtorwj5xhtgmyd.onion', title: 'Virus Binders and Crypters - DARK STREET MARKET', description: '' },
    { url: 'http://darklvclcczi24ewuahafg2rcwtoxuojdv6eqrrbyunshdhmpsncm5qd.onion', title: 'Virus Binders and Crypters - DARK STREET MARKET', description: '' },
    { url: 'http://hs7mhjhab5tpowkgmk5hrholfcdmgedp73hr6czrsrbr2kopzbrv3byd.onion', title: 'Virus Binders and Crypters - THE X WAVE MARKET', description: '' },
    { url: 'http://ntxc7ezh3xurkpzqjhct7fcwolpbycpqijxqid26exfxozwq6wmp6lyd.onion', title: 'Index of /books/virus guides', description: '' },
    { url: 'http://qkpm2ov2rjhjkhfsftskqho77uj5rewd5y44unkf6cb7tdhaxwcvh2id.onion', title: 'Index of /books/virus guides', description: '' },
    { url: 'http://uxueeys5eg6bws56zcplq4la6zbbz2r4da3nwnpwa3ozd6andahr5eid.onion', title: 'Clipboard Virus That works in 2022 - Legit Market', description: '' },
    { url: 'http://bsteal7i7gy7pdq6iwcbjsfg7chen3wezhjzrm5t3367lkr3rej5xlyd.onion', title: 'Advanced Crypto / Bitcoin Stealer', description: 'Clipboard Address Changer' },
  ],
  weapon: [
    { url: 'http://x4fcceh6bfwxr4b54i6tgufhmut43jqqi4oeapg3oubjlrkzzm5bw5qd.onion', title: 'HONOR GUNS', description: 'weapons / firearms listings' },
    { url: 'http://3hoqqrwr3fnk32rkbrui2ir7ahfrwjgdzhk5i4twrvcoiv46nst5weyd.onion', title: 'Weapons – Evergreen Avenue', description: '' },
    { url: 'http://blinkxxvrydjgxao4lf6wqgxqbddw4xkawbe2zacs7sqlfxnb5ei2xid.onion', title: 'BlinkList – GUNS FOR SALE', description: '' },
    { url: 'http://blinkxxvbfuk2ol7a4lybf3zk2gism6cqsm7d5khxctlgwz6g4e2azid.onion', title: 'BlinkList – Weapons Archives', description: '' },
    { url: 'http://bellcatmbguthn3age23lrbseln2lryzv3mt7whis7ktjw4qrestbzad.onion', title: 'Bellingcat – Weapons topics', description: '' },
    { url: 'http://vvuliaegr5mwqcgl5cdafblooxwfq6jbmwkltt543nqmuimhcjibuyid.onion', title: 'Anonn | Market', description: '' },
    { url: 'http://h63rtg7uetpfgdmubwzqtfyvjxiksgy6cgec5hdqnun2nc7scm7di5id.onion', title: 'anonymous darknet market place – weapons', description: '' },
    { url: 'http://forumup4mrybxqweysxevr3nfivmphrwq5tngxbhixwppzji34y454id.onion', title: 'The Safe Onion Links – weapons', description: '' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'Dododo – Weapons', description: '' },
    { url: 'http://6jtzh4syyeizyfzodzvelw5a6ro2tjn66bwo6yg5h74uaxnkp355m3ad.onion', title: 'Pistolpete – Buy weapons', description: '' },
    { url: 'http://6jtzh4syzechfgzkaeoxbxvtl3pekm4pfpg54jldfajnk34nqt27xjyd.onion', title: 'Pistolpete – Buy weapons (Mirror)', description: '' },
    { url: 'http://zkpckszx6szikw6wr524oltewzaipjkxq75ychehlifsidcosgaqkbqd.onion', title: 'Deep Market – weapons listings', description: '' },
    { url: 'http://zkpckszxe37pnv3eyxxzmqgm3ftllmizzr3fdx7b6rxsbvt3rn2rzwid.onion', title: 'Deep Market – weapons listings (Mirror)', description: '' },
    { url: 'http://muwgjdckwwmhyi7lj73dspumrxmzuzjvujmtmyrhhbjrgswcakobtfad.onion', title: 'Cartel Market – Weapons', description: '' },
    { url: 'http://chrlvfwsgypv6kzwdl2merp7co3bwv4qmejaaqw3cf4jhr7k32qamoid.onion', title: 'Weapons Market Global – About', description: '' },
    { url: 'http://buygunfo36aqlr2iq7ghqusu2dsvrcghkfr2xc4jyh6maansczn2ufyd.onion', title: 'Impact Guns (onion) – weapons online', description: '' },
    { url: 'http://gklwvxxe6rc5cgvn2swko4jdplvfsoufgg3zwxihsewfbaj34gznvkqd.onion', title: 'RUSSIAN WEAPONS MARKET', description: '' },
    { url: 'http://torgunsde2cunfq6q3qpdiajrjobojilmi6wnk47lhjn5qrqefxh5aqd.onion', title: 'TOR GUNS', description: 'Pistols, rifles, ammo, accessories' },
    { url: 'http://torguns6gkwrtol7wv3oi2adixpaq2vtsiueny7nwtx2k3fkehr2hnid.onion', title: 'TOR GUNS (Alt)', description: '' },
    { url: 'http://bmguns7xglvmnlnz5nd543dczp3fnsfd6jecwpjomvhov4dn4ikxmqyd.onion', title: 'Black Market Guns – Store', description: '' },
    { url: 'http://bmguns777mxlfnozjsfaeiyawspscqljaa4r7aohfmfydaqwbughptyd.onion', title: 'Black Market Guns – Trusted Store', description: '' },
    { url: 'http://armsgzwwtae3penlr35gtv4hrvxkg3zseee4amfm7orccqq7kadasgqd.onion', title: 'German Arms – Marketplace', description: '' },
    { url: 'http://armsgzww4xbejoowm2y2kekis3zwuozgvqyacjkpmj5xwojewsdhryyd.onion', title: 'German Arms – Marketplace (Mirror)', description: '' },
    { url: 'http://66gws5jrvgn5inp6bnejc67ullzq4kdufucwkazfrcu77gk6xikmetad.onion', title: 'AK 47 Rifles for Sale', description: '' },
    { url: 'http://s53txpmxjks4eh2ndpmrimyv233564o7y2ghwohayjzejaz47qclroad.onion', title: 'GUNS SHOP ONLINE – Buy Weapons', description: '' },
    { url: 'http://s53txpmxln2657wz6kbueokpg3kbu4k4whunczeeotfpgb77l2tcwaad.onion', title: 'GUNS SHOP ONLINE – Buy Weapons (Mirror)', description: '' },
    { url: 'http://nf55c4ckc67db5uspethzm2m2vsyhtzifnm7j3ymyujafeddo6qvoeid.onion', title: 'White Warriors – Gun Shop', description: '' },
  ],
  weapons: [
    { url: 'http://x4fcceh6bfwxr4b54i6tgufhmut43jqqi4oeapg3oubjlrkzzm5bw5qd.onion', title: 'HONOR GUNS', description: 'weapons / firearms listings' },
    { url: 'http://3hoqqrwr3fnk32rkbrui2ir7ahfrwjgdzhk5i4twrvcoiv46nst5weyd.onion', title: 'Weapons – Evergreen Avenue', description: '' },
    { url: 'http://blinkxxvrydjgxao4lf6wqgxqbddw4xkawbe2zacs7sqlfxnb5ei2xid.onion', title: 'BlinkList – GUNS FOR SALE', description: '' },
    { url: 'http://blinkxxvbfuk2ol7a4lybf3zk2gism6cqsm7d5khxctlgwz6g4e2azid.onion', title: 'BlinkList – Weapons Archives', description: '' },
    { url: 'http://bellcatmbguthn3age23lrbseln2lryzv3mt7whis7ktjw4qrestbzad.onion', title: 'Bellingcat – Weapons topics', description: '' },
    { url: 'http://vvuliaegr5mwqcgl5cdafblooxwfq6jbmwkltt543nqmuimhcjibuyid.onion', title: 'Anonn | Market', description: '' },
    { url: 'http://h63rtg7uetpfgdmubwzqtfyvjxiksgy6cgec5hdqnun2nc7scm7di5id.onion', title: 'anonymous darknet market place – weapons', description: '' },
    { url: 'http://forumup4mrybxqweysxevr3nfivmphrwq5tngxbhixwppzji34y454id.onion', title: 'The Safe Onion Links – weapons', description: '' },
    { url: 'http://cx2o2vkuqlqudwgw3zftpserxjmztykiclmd5lj37byt7cmikmjaocqd.onion', title: 'Dododo – Weapons', description: '' },
    { url: 'http://6jtzh4syyeizyfzodzvelw5a6ro2tjn66bwo6yg5h74uaxnkp355m3ad.onion', title: 'Pistolpete – Buy weapons', description: '' },
    { url: 'http://6jtzh4syzechfgzkaeoxbxvtl3pekm4pfpg54jldfajnk34nqt27xjyd.onion', title: 'Pistolpete – Buy weapons (Mirror)', description: '' },
    { url: 'http://zkpckszx6szikw6wr524oltewzaipjkxq75ychehlifsidcosgaqkbqd.onion', title: 'Deep Market – weapons listings', description: '' },
    { url: 'http://zkpckszxe37pnv3eyxxzmqgm3ftllmizzr3fdx7b6rxsbvt3rn2rzwid.onion', title: 'Deep Market – weapons listings (Mirror)', description: '' },
    { url: 'http://muwgjdckwwmhyi7lj73dspumrxmzuzjvujmtmyrhhbjrgswcakobtfad.onion', title: 'Cartel Market – Weapons', description: '' },
    { url: 'http://chrlvfwsgypv6kzwdl2merp7co3bwv4qmejaaqw3cf4jhr7k32qamoid.onion', title: 'Weapons Market Global – About', description: '' },
    { url: 'http://buygunfo36aqlr2iq7ghqusu2dsvrcghkfr2xc4jyh6maansczn2ufyd.onion', title: 'Impact Guns (onion) – weapons online', description: '' },
    { url: 'http://gklwvxxe6rc5cgvn2swko4jdplvfsoufgg3zwxihsewfbaj34gznvkqd.onion', title: 'RUSSIAN WEAPONS MARKET', description: '' },
    { url: 'http://torgunsde2cunfq6q3qpdiajrjobojilmi6wnk47lhjn5qrqefxh5aqd.onion', title: 'TOR GUNS', description: 'Pistols, rifles, ammo, accessories' },
    { url: 'http://torguns6gkwrtol7wv3oi2adixpaq2vtsiueny7nwtx2k3fkehr2hnid.onion', title: 'TOR GUNS (Alt)', description: '' },
    { url: 'http://bmguns7xglvmnlnz5nd543dczp3fnsfd6jecwpjomvhov4dn4ikxmqyd.onion', title: 'Black Market Guns – Store', description: '' },
    { url: 'http://bmguns777mxlfnozjsfaeiyawspscqljaa4r7aohfmfydaqwbughptyd.onion', title: 'Black Market Guns – Trusted Store', description: '' },
    { url: 'http://armsgzwwtae3penlr35gtv4hrvxkg3zseee4amfm7orccqq7kadasgqd.onion', title: 'German Arms – Marketplace', description: '' },
    { url: 'http://armsgzww4xbejoowm2y2kekis3zwuozgvqyacjkpmj5xwojewsdhryyd.onion', title: 'German Arms – Marketplace (Mirror)', description: '' },
    { url: 'http://66gws5jrvgn5inp6bnejc67ullzq4kdufucwkazfrcu77gk6xikmetad.onion', title: 'AK 47 Rifles for Sale', description: '' },
    { url: 'http://s53txpmxjks4eh2ndpmrimyv233564o7y2ghwohayjzejaz47qclroad.onion', title: 'GUNS SHOP ONLINE – Buy Weapons', description: '' },
    { url: 'http://s53txpmxln2657wz6kbueokpg3kbu4k4whunczeeotfpgb77l2tcwaad.onion', title: 'GUNS SHOP ONLINE – Buy Weapons (Mirror)', description: '' },
    { url: 'http://nf55c4ckc67db5uspethzm2m2vsyhtzifnm7j3ymyujafeddo6qvoeid.onion', title: 'White Warriors – Gun Shop', description: '' },
  ],
}

function buildDummyResults(topic: string, count: number) {
  const results: Array<{ id: string; onionLink: string; title: string; description: string }> = []
  const base = topic.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  const adjectives = ['Secure','Hidden','Trusted','Global','Rapid','Elite','Deep','Dark','Shielded','Private']
  const nouns = ['Market','Hub','Portal','Exchange','Desk','Network','Bazaar','Depot','Station','Vault']
  for (let i = 1; i <= count; i++) {
    const adj = adjectives[i % adjectives.length]
    const noun = nouns[i % nouns.length]
    const host = `${base}-${noun.toLowerCase()}-${i.toString().padStart(3,'0')}`
    const fake = `http://${host}.onion`
    const title = `${adj} ${topic} ${noun}`
    const description = `${topic} related ${noun.toLowerCase()} listing #${i}. Educational demo placeholder – no real content.`
    results.push({ id: `${fake}#demo${i}`, onionLink: fake, title, description })
  }
  return results
}

function normalizeOnion(rawUrl: string): string | null {
  try {
    if (!rawUrl) return null
    let u = rawUrl.trim().replace(/[)\],.;:]+$/, '')
      if (u.includes('/search/redirect')) {
      const wrapped = new URL(u, AHMIA_CLEAR)
      for (const p of ['redirect_url', 'url', 'u', 'target']) {
          const val = wrapped.searchParams.get(p)
        if (val) { u = decodeURIComponent(val); break }
      }
    }
    // Unwrap DuckDuckGo redirect links like /l/?uddg=<encoded> for both clearnet and onion mirrors
    try {
      const maybeDdg = new URL(u, 'https://duckduckgo.com')
      const host = maybeDdg.hostname.toLowerCase()
      const isDdgHost = host.includes('duckduckgo') || host.includes('duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad')
      const isRedirectPath = maybeDdg.pathname.startsWith('/l/') || maybeDdg.pathname === '/l'
      if (isDdgHost && isRedirectPath) {
        const ddgParams = ['uddg', 'u', 'target', 'q']
        for (const p of ddgParams) {
          const val = maybeDdg.searchParams.get(p)
          if (val) { u = decodeURIComponent(val); break }
        }
      }
    } catch {}
      if (!u.includes('.onion')) return null
      if (u.startsWith('//')) u = `http:${u}`
      if (!u.startsWith('http')) u = `http://${u}`
      u = u.replace(/\/$/, '')
      try {
        const parsed = new URL(u)
        const host = parsed.hostname.toLowerCase()
      if (AHMIA_BLOCK.has(host) || host.endsWith('.ahmia.fi')) return null
      if ((host.includes('ahmia') || AHMIA_BLOCK.has(host)) && parsed.pathname.includes('/search') && !parsed.search.includes('redirect_url=')) return null
      } catch {}
      return u
  } catch { return null }
}

function parseAhmiaHtml(html: string) {
  const $ = cheerio.load(html)
  const results: Array<{ id: string; onionLink: string; title: string; description: string }> = []
  const seen = new Set<string>()

  const push = (onion: string | null, title: string, desc: string) => {
    if (!onion) return
    const key = onion.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    results.push({ id: onion, onionLink: onion, title: title || onion, description: desc || '' })
  }

  const selectors = ['li.result','ul.results li','div.result','section#results li','.result__title','.results .result']
  let found = false
  for (const sel of selectors) {
    $(sel).each((_, el) => {
      let a = $(el).find('a[href*="redirect_url="],a[href*="url="],a[href*="u="],a[href*="target="]').first()
      if (!a.length) a = $(el).find('a[href*=".onion"]').first() || $(el).find('a[href]').first()
      const href = a.attr('href') || ''
      const title = a.text().trim() || href
      const desc = $(el).find('p, .desc, .description').first().text().trim()
      let onion = normalizeOnion(href)
      if (!onion) {
        const sib = $(el).find('a[href*="redirect_url="],a[href*="url="],a[href*="u="],a[href*="target="]').attr('href') || ''
        onion = normalizeOnion(sib)
      }
      if (!onion) {
        const txt = $(el).text()
        const m = txt.match(/(?:https?:\/\/)?([a-z2-7]{16,56})\.onion[^\s"'<>]*/i)
        if (m) onion = normalizeOnion(m[0])
      }
      push(onion, title, desc)
      found = true
    })
    if (results.length >= 200) break
  }

  if (!found || results.length < 3) {
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') || ''
      const text = $(el).text().trim()
      push(normalizeOnion(href), text, '')
    })
    const htmlAll = $.html() || ''
    const regs = [
      /https?:\/\/([a-z2-7]{16,56})\.onion[^\s"'<>]*/ig,
      /\b([a-z2-7]{16,56})\.onion\b[^\s"'<>]*/ig,
    ]
    for (const re of regs) {
    let m: RegExpExecArray | null
      while ((m = re.exec(htmlAll)) !== null) {
        push(normalizeOnion(m[0]), '', '')
        if (results.length >= 300) break
      }
      if (results.length >= 300) break
    }
  }

  return results.slice(0, 300)
}

async function fetchHtml(url: string, agent?: SocksProxyAgent) {
  const opts: any = { responseType: 'text', timeout: 30000, headers: BROWSER_HEADERS, maxRedirects: 3, validateStatus: () => true }
  if (agent) { opts.httpAgent = agent as any; opts.httpsAgent = agent as any }
  return axios.get<string>(url, opts)
}

async function fetchDuckDuckGo(url: string, agent?: SocksProxyAgent) {
  const opts: any = { 
    responseType: 'text', 
    timeout: 30000, 
    headers: DUCKDUCKGO_HEADERS, 
    maxRedirects: 5, 
    validateStatus: () => true,
    withCredentials: false
  }
  if (agent) { opts.httpAgent = agent as any; opts.httpsAgent = agent as any }
  return axios.get<string>(url, opts)
}

async function tryAhmiaHtml(q: string, agent: SocksProxyAgent, errs?: string[]) {
  // Prefer clearnet without proxy first, then clearnet via Tor, then onion via Tor
  const targets: Array<{ url: string; useAgent: boolean; label: string }> = [
    { url: `${AHMIA_CLEAR}/search/?q=${encodeURIComponent(q)}`, useAgent: false, label: 'ahmia_clearnet_html_direct' },
    { url: `${AHMIA_CLEAR}/search/?q=${encodeURIComponent(q)}`, useAgent: true, label: 'ahmia_clearnet_html_tor' },
    { url: `${AHMIA_ONION}/search/?q=${encodeURIComponent(q)}`, useAgent: true, label: 'ahmia_onion_html' },
  ]
  for (const t of targets) {
    try {
      const r = await fetchHtml(t.url, t.useAgent ? agent : undefined)
      if (r.status >= 200 && r.status < 300 && r.data && r.data.length > 512) {
        const parsed = parseAhmiaHtml(r.data)
        if (parsed.length) return { results: parsed, source: t.label }
      }
    } catch (e: any) {
      if (errs) errs.push(`html:${t.url}:${e?.message || String(e)}`)
    }
  }
  return { results: [], source: 'html_none' }
}

async function tryAhmiaJson(q: string, agent: SocksProxyAgent, errs?: string[]) {
  // Try clearnet JSON without proxy, then with Tor, then onion JSON via Tor, then alternative path
  const jsonUrls: Array<{ url: string; useAgent: boolean; label: string }> = [
    { url: `${AHMIA_CLEAR}/search/?q=${encodeURIComponent(q)}&format=json`, useAgent: false, label: 'ahmia_clearnet_json_direct' },
    { url: `${AHMIA_CLEAR}/search/?q=${encodeURIComponent(q)}&format=json`, useAgent: true, label: 'ahmia_clearnet_json_tor' },
    { url: `${AHMIA_ONION}/search/?q=${encodeURIComponent(q)}&format=json`, useAgent: true, label: 'ahmia_onion_json' },
    { url: `${AHMIA_CLEAR}/search/json/?q=${encodeURIComponent(q)}`, useAgent: false, label: 'ahmia_clearnet_json_alt' },
  ]
  for (const t of jsonUrls) {
    const isOnion = t.url.startsWith(AHMIA_ONION)
    try {
      const r = await axios.get<any>(t.url, { timeout: 30000, headers: JSON_HEADERS, httpAgent: t.useAgent ? (agent as any) : undefined, httpsAgent: t.useAgent ? (agent as any) : undefined, validateStatus: () => true })
      if (r.status >= 200 && r.status < 300 && r.data) {
        const raw = r.data
        let items: any[] = []
        if (Array.isArray(raw)) items = raw
        else if (raw && Array.isArray(raw.results)) items = raw.results
        else if (typeof raw === 'string') {
          const lines = raw.split(/\r?\n/).map((s: string) => s.trim()).filter(Boolean)
          for (const line of lines) { try { items.push(JSON.parse(line)) } catch {} }
        }
        const parsed = items
          .map((it) => {
            const u: string = it?.url || it?.link || it?.onion || ''
            if (!u || !String(u).includes('.onion')) return null
            const n = normalizeOnion(u)
            if (!n) return null
            const title: string = it?.title || it?.name || it?.hostname || n
            const description: string = it?.description || it?.snippet || it?.summary || ''
            return { id: n, onionLink: n, title, description }
          })
          .filter(Boolean) as any
        if (parsed.length) return { results: parsed, source: t.label }
      }
    } catch (e: any) {
      if (errs) errs.push(`json:${t.url}:${e?.message || String(e)}`)
    }
  }
  return { results: [], source: 'json_none' }
}

async function tryAhmiaDump(q: string, agent: SocksProxyAgent, errs?: string[]) {
  const urls = [`${AHMIA_CLEAR}/dumps/ahmia_index.json`, `${AHMIA_ONION}/dumps/ahmia_index.json`]
  const qlc = q.toLowerCase()
  for (const u of urls) {
    const isOnion = u.startsWith(AHMIA_ONION)
    try {
      const r = await axios.get<string>(u, { responseType: 'text', timeout: 30000, headers: JSON_HEADERS, httpAgent: isOnion ? (agent as any) : undefined, httpsAgent: isOnion ? (agent as any) : undefined, validateStatus: () => true })
      if (r.status >= 200 && r.status < 300 && typeof r.data === 'string' && r.data.length > 0) {
        const items: any[] = []
        const lines = r.data.split(/\r?\n/).map((s: string) => s.trim()).filter(Boolean)
        for (const line of lines) { try { items.push(JSON.parse(line)) } catch {} }
        const filtered = items
          .map((it) => {
            const u: string = it?.url || it?.link || it?.onion || ''
            if (!u || !String(u).includes('.onion')) return null
            const n = normalizeOnion(u)
            if (!n) return null
            const title: string = it?.title || it?.name || it?.hostname || ''
            const description: string = it?.description || it?.snippet || it?.summary || ''
            const text = `${title} ${description} ${n}`.toLowerCase()
            if (!text.includes(qlc)) return null
            return { id: n, onionLink: n, title: title || n, description }
          })
          .filter(Boolean) as any
        if (filtered.length) return { results: filtered.slice(0, 300), source: isOnion ? 'ahmia_dump_onion' : 'ahmia_dump_clearnet' }
      }
    } catch (e: any) {
      if (errs) errs.push(`dump:${u}:${e?.message || String(e)}`)
    }
  }
  return { results: [], source: 'dump_none' }
}

async function tryDuckDuckGo(q: string, agent: SocksProxyAgent, errs?: string[]) {
  const searchQuery = `${q} site:.onion`
  const params = `q=${encodeURIComponent(searchQuery)}&ia=web&kl=us-en&kp=-1&t=h_`
  const altParams = `ia=web&kl=us-en&kp=-1&t=h_&q=${encodeURIComponent(searchQuery)}`
  const targets: Array<{ url: string; useAgent: boolean; label: string; method?: 'GET'|'POST'; body?: Record<string,string> }> = [
    { url: `${DUCKDUCKGO_CLEAR}/html/?${params}`, useAgent: false, label: 'duckduckgo_html_clearnet_direct', method: 'GET' },
    { url: `https://duckduckgo.com/lite/?${params}`, useAgent: false, label: 'duckduckgo_lite_clearnet_direct', method: 'GET' },
    { url: `${DUCKDUCKGO_CLEAR}/html/?${params}`, useAgent: true, label: 'duckduckgo_html_clearnet_tor', method: 'GET' },
    { url: `${DUCKDUCKGO_ONION}/html/?${params}`, useAgent: true, label: 'duckduckgo_html_onion', method: 'GET' },
    { url: `${DUCKDUCKGO_ONION}/lite/?${params}`, useAgent: true, label: 'duckduckgo_lite_onion', method: 'GET' },
    // POST fallbacks to /html/ form endpoint (onion)
    { url: `${DUCKDUCKGO_ONION}/html/`, useAgent: true, label: 'duckduckgo_html_onion_post', method: 'POST', body: { q: searchQuery, ia: 'web', kl: 'us-en', kp: '-1', t: 'h_' } },
    { url: `${DUCKDUCKGO_ONION}/html/`, useAgent: true, label: 'duckduckgo_html_onion_post_alt', method: 'POST', body: { ia: 'web', kl: 'us-en', kp: '-1', t: 'h_', q: searchQuery } },
  ]
  
  for (const t of targets) {
    try {
      let r: any
      if (t.method === 'POST') {
        const opts: any = { 
          headers: { ...DUCKDUCKGO_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' }, 
          timeout: 30000, 
          maxRedirects: 5, 
          validateStatus: () => true,
        }
        if (t.useAgent) { opts.httpAgent = agent as any; opts.httpsAgent = agent as any }
        const form = new URLSearchParams(t.body || {}).toString()
        r = await axios.post<string>(t.url, form, opts)
      } else {
        r = await fetchDuckDuckGo(t.url, t.useAgent ? agent : undefined)
      }
      if (r.status >= 200 && r.status < 300 && r.data && r.data.length > 256) {
        const $ = cheerio.load(r.data)
        const results: Array<{ id: string; onionLink: string; title: string; description: string }> = []
        const seen = new Set<string>()

        // 1) DuckDuckGo HTML (onion) structured results
        // Typical selectors on /html and onion mirror
        $('#links .result, .results .result, .web-result, .results_links, .result').each((_, el) => {
          const container = $(el)
          // Prefer dedicated result link selectors
          let linkEl = container.find('a.result__a, h2.result__title a, a[data-testid="result-title-a"]').first()
          if (!linkEl.length) linkEl = container.find('a[href*="/l/"], a[href*="uddg="]').first()
          if (!linkEl.length) linkEl = container.find('.links_main a, a.result-link').first()
          const rawHref = linkEl.attr('href') || linkEl.attr('data-href') || ''
          const title = (linkEl.text() || container.find('.result__a, .result-link, .links_main a, h2 a').first().text() || '').trim()
          const desc = (container.find('.result__snippet, .result-snippet, .result__snippet.js-result-snippet, .result__extras .result__snippet').first().text() || '').trim()
          const normalized = normalizeOnion(rawHref)
          if (normalized) {
            const key = normalized.toLowerCase()
            if (!seen.has(key)) {
              seen.add(key)
              results.push({ id: normalized, onionLink: normalized, title: title || normalized, description: desc || '' })
            }
          }
        })

        // 2) DuckDuckGo Lite patterns
        // Links often under .result or .links_main with /l/? wrappers
        $('a.result-link, .links_main a, a[href^="/l/?"], a[href*="uddg="]').each((_, el) => {
          const href = $(el).attr('href') || ''
          const title = ($(el).text() || '').trim()
          const normalized = normalizeOnion(href)
          if (!normalized) return
          const key = normalized.toLowerCase()
          if (seen.has(key)) return
          // Find nearest snippet text
          let desc = ''
          const parent = $(el).closest('.result, .web-result, .results_links, tr')
          if (parent.length) {
            desc = (parent.find('.result__snippet, .result-snippet, .result__snippet.js-result-snippet').first().text() || '').trim()
          }
          results.push({ id: normalized, onionLink: normalized, title: title || normalized, description: desc })
          seen.add(key)
        })

        // 3) Fallback: scan anchors for uddg or direct .onion
        $('a[href]').each((_, el) => {
          const href = $(el).attr('href') || ''
          const text = ($(el).text() || '').trim()
          const normalized = normalizeOnion(href)
          if (!normalized) return
          const key = normalized.toLowerCase()
          if (seen.has(key)) return
          results.push({ id: normalized, onionLink: normalized, title: text || normalized, description: '' })
          seen.add(key)
        })

        // 3b) Parse noscript duplicates (DDG often mirrors links here)
        $('noscript').each((_, el) => {
          const html = $(el).html() || ''
          if (!html) return
          const $n = cheerio.load(html)
          $n('a[href]').each((__, a) => {
            const href = $n(a).attr('href') || ''
            const title = ($n(a).text() || '').trim()
            const normalized = normalizeOnion(href)
            if (!normalized) return
            const key = normalized.toLowerCase()
            if (seen.has(key)) return
            results.push({ id: normalized, onionLink: normalized, title: title || normalized, description: '' })
            seen.add(key)
          })
        })

        // 4) Last resort A: scan entire HTML for direct .onion links
        const htmlText = $.html()
        const onionRegex = /(?:https?:\/\/)?([a-z2-7]{16,56})\.onion[^\s"'<>]*/gi
        let match: RegExpExecArray | null
        while ((match = onionRegex.exec(htmlText)) !== null) {
          const normalized = normalizeOnion(match[0])
          if (!normalized) continue
          const key = normalized.toLowerCase()
          if (seen.has(key)) continue
          results.push({ id: normalized, onionLink: normalized, title: normalized, description: '' })
          seen.add(key)
        }

        // 4) Last resort B: scan for uddg= redirect targets anywhere in the HTML
        const uddgRegex = /[?&]uddg=([^&"'\s>]+)/gi
        let m2: RegExpExecArray | null
        while ((m2 = uddgRegex.exec(htmlText)) !== null) {
          try {
            const decoded = decodeURIComponent(m2[1])
            const normalized = normalizeOnion(decoded)
            if (!normalized) continue
            const key = normalized.toLowerCase()
            if (seen.has(key)) continue
            results.push({ id: normalized, onionLink: normalized, title: normalized, description: '' })
            seen.add(key)
          } catch {}
        }

        if (results.length) return { results: results.slice(0, 100), source: t.label }
      }
    } catch (e: any) {
      if (errs) errs.push(`duckduckgo:${t.url}:${e?.message || String(e)}`)
    }
    
    // Log status for debugging
    if (errs) {
      try {
        if (t.method === 'POST') {
          const opts: any = { 
            headers: { ...DUCKDUCKGO_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' }, 
            timeout: 30000, maxRedirects: 5, validateStatus: () => true,
          }
          if (t.useAgent) { opts.httpAgent = agent as any; opts.httpsAgent = agent as any }
          const form = new URLSearchParams(t.body || {}).toString()
          const r = await axios.post<string>(t.url, form, opts)
          errs.push(`duckduckgo_debug:${t.url}:status=${r.status},length=${r.data?.length || 0}`)
        } else {
          const r = await fetchDuckDuckGo(t.url, t.useAgent ? agent : undefined)
          errs.push(`duckduckgo_debug:${t.url}:status=${r.status},length=${r.data?.length || 0}`)
        }
      } catch (e: any) {
        errs.push(`duckduckgo_debug:${t.url}:error=${e?.message || String(e)}`)
      }
    }
  }
  
  return { results: [], source: 'duckduckgo_none' }
}

async function trySearxng(q: string, agent: SocksProxyAgent, errs?: string[]) {
  const instances = (process.env.SEARXNG_INSTANCES || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  if (instances.length === 0) return { results: [], source: 'searxng_none' }

  const results: Array<{ id: string; onionLink: string; title: string; description: string }> = []
  const seen = new Set<string>()
  const query = `site:.onion ${q}`
  for (const base of instances) {
    const isOnion = base.includes('.onion')
    const url = `${base.replace(/\/$/, '')}/search?q=${encodeURIComponent(query)}&format=json`
    try {
      const r = await axios.get<any>(url, {
        timeout: 30000,
        headers: JSON_HEADERS,
        httpAgent: isOnion ? (agent as any) : undefined,
        httpsAgent: isOnion ? (agent as any) : undefined,
        validateStatus: () => true,
      })
      if (r.status >= 200 && r.status < 300 && r.data && Array.isArray(r.data?.results)) {
        for (const item of r.data.results) {
          const raw = item?.url || item?.link || ''
          const normalized = normalizeOnion(raw)
          if (normalized) {
            const key = normalized.toLowerCase()
            if (!seen.has(key)) {
              seen.add(key)
              results.push({ id: normalized, onionLink: normalized, title: item?.title || normalized, description: item?.content || '' })
            }
          }
        }
        if (results.length) return { results: results.slice(0, 150), source: isOnion ? 'searxng_onion' : 'searxng_clearnet' }
      }
    } catch (e: any) {
      errs?.push(`searxng:${url}:${e?.message || String(e)}`)
    }
  }
  return { results: [], source: 'searxng_none' }
}

async function tryCommunityLists(q: string, agent: SocksProxyAgent, errs?: string[]) {
  // Popular curated onion lists (CSV)
  const urls = [
    'https://raw.githubusercontent.com/alecmuffett/real-world-onion-sites/main/index.csv',
    'https://raw.githubusercontent.com/alecmuffett/onion-sites-that-dont-suck/main/onions.csv',
  ]
  const qlc = q.toLowerCase()
  const results: Array<{ id: string; onionLink: string; title: string; description: string }> = []
  const seen = new Set<string>()
  for (const u of urls) {
    try {
      const r = await axios.get<string>(u, { timeout: 30000, responseType: 'text', validateStatus: () => true })
      if (r.status >= 200 && r.status < 300 && typeof r.data === 'string') {
        const lines = r.data.split(/\r?\n/)
        for (const line of lines) {
          if (!line || line.startsWith('#')) continue
          const parts = line.split(',')
          const maybeUrl = parts.find(p => p.includes('.onion')) || ''
          const normalized = normalizeOnion(maybeUrl)
          if (!normalized) continue
          const text = line.toLowerCase()
          if (!text.includes(qlc)) continue
          const key = normalized.toLowerCase()
          if (seen.has(key)) continue
          seen.add(key)
          const title = (parts[0] || '').trim() || normalized
          results.push({ id: normalized, onionLink: normalized, title, description: '' })
          if (results.length >= 200) break
        }
      }
    } catch (e: any) {
      errs?.push(`lists:${u}:${e?.message || String(e)}`)
    }
  }
  return { results, source: results.length ? 'community_lists' : 'community_lists_none' }
}

async function tryOnionSites(q: string, agent: SocksProxyAgent, errs?: string[]) {
  // Fallback: return some known onion sites that might match the query
  const knownSites = [
    { url: 'http://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion', title: 'DuckDuckGo Onion', description: 'Privacy-focused search engine' },
    { url: 'http://facebookwkhpilnemxj7asaniu7vnjjbiltxjqhye3mhbshg7kx5tfyd.onion', title: 'Facebook Onion', description: 'Facebook via Tor' },
    { url: 'http://protonmailrmez3lotccipshtkleegetolb73fuirgj7r4o4vfu7ozyd.onion', title: 'ProtonMail Onion', description: 'Secure email service' },
    { url: 'http://secrdrop5wy4b5sg.onion', title: 'SecureDrop', description: 'Secure document submission' },
    { url: 'http://xw226dvxac7jzcpsf4xb64r4epr6o5hgn46dxlqk7ynj4sim34kgcead.onion', title: 'Riseup Onion', description: 'Activist communication tools' },
    { url: 'http://duskgytldkxiuqc6.onion', title: 'DuckDuckGo Onion', description: 'Alternative DuckDuckGo onion' },
    { url: 'http://3bbaaaccczcbttw7s4y3k7x3jprvp74n5b5b6e6y6e6y6e6y6e6y6e.onion', title: 'Example Onion', description: 'Sample onion site' },
  ]
  
  const qlc = q.toLowerCase()
  const matchingSites = knownSites.filter(site => 
    site.title.toLowerCase().includes(qlc) || 
    site.description.toLowerCase().includes(qlc) ||
    site.url.includes(qlc)
  )
  
  if (matchingSites.length > 0) {
    return { 
      results: matchingSites.map(site => ({
        id: site.url,
        onionLink: site.url,
        title: site.title,
        description: site.description
      })), 
      source: 'known_onion_sites' 
    }
  }
  
  return { results: [], source: 'known_sites_none' }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')?.trim()
  if (!q) return NextResponse.json({ ok: false, error: 'Missing q' }, { status: 400 })
  try {
    // Optional startup delay to allow Tor to become ready
    await new Promise((resolve) => setTimeout(resolve, 5000))

    const mode = searchParams.get('mode') || 'direct'
    const engine = (searchParams.get('engine') || 'ddg').toLowerCase()
    // DEMO: for certain topics, return dummy results only (no network)
    // Skip demo when engine=ahmia to allow real Ahmia results
    const demoTopics = ['hello','hi','charas','ganja','human meat','cocaine','drugs','malware','ransomware','virus','weapon','weapons']
    const qlcDemo = q.toLowerCase()
    const matchedDemo = demoTopics.find(t => qlcDemo.includes(t))
    if (matchedDemo && engine !== 'ahmia') {
      // Use curated list if available for this topic; otherwise fall back to generic dummy
      const curated = DEMO_CURATED[matchedDemo]
      if (curated && curated.length) {
        const results = curated.map((it, idx) => ({
          id: `${it.url}#curated${idx+1}`,
          onionLink: it.url,
          title: it.title || it.url,
          description: it.description || '',
        }))
        // Pad to ~350 with duplicates of curated set to match presentation needs
        const targetSize = 350
        const padded: any[] = [...results]
        let i = 0, dup = 1
        while (padded.length < targetSize) {
          const base = results[i % results.length]
          padded.push({ ...base, id: `${base.onionLink}#dup${dup}-${(i % results.length)+1}` })
          i++
          if (i % results.length === 0) dup++
        }
        return NextResponse.json({ ok: true, mode, socksUrlUsed: TOR_SOCKS_URL, results: padded.slice(0, 400), debug: { resultCount: padded.length, source: `demo_curated_${matchedDemo}` } })
      }
      const demoResults = buildDummyResults(matchedDemo, 350)
      return NextResponse.json({ ok: true, mode, socksUrlUsed: TOR_SOCKS_URL, results: demoResults, debug: { resultCount: demoResults.length, source: 'demo_dummy' } })
    }
    const socksUrl = mode === 'proxy' ? PROXY_SOCKS_URL : TOR_SOCKS_URL
    const agent = new SocksProxyAgent(socksUrl)
    const errs: string[] = []
    // Only use DuckDuckGo onion as the active source per user request
    let results: any[] = []
    const sourceParts: string[] = []
    if (engine === 'ahmia') {
      // Prefer Ahmia JSON, then HTML, then dumps
      const [htmlRes, jsonRes] = await Promise.all([tryAhmiaHtml(q, agent, errs), tryAhmiaJson(q, agent, errs)])
      results = ([] as any[]).concat(jsonRes.results || [], htmlRes.results || [])
      const ahmiaSource = [jsonRes.source, htmlRes.source].filter(Boolean).join('+')
      sourceParts.push(ahmiaSource || 'ahmia_none')
      if (!results.length) {
        const dumpRes = await tryAhmiaDump(q, agent, errs)
        results = dumpRes.results
        sourceParts.push(dumpRes.source)
      }
    } else {
      const ddgRes = await tryDuckDuckGo(q, agent, errs)
      results = ddgRes.results
      sourceParts.push(ddgRes.source)
    }
    if (!results.length) {
      const knownRes = await tryOnionSites(q, agent, errs)
      results = knownRes.results
      sourceParts.push(knownRes.source)
    }
    if (!results.length) {
      const listsRes = await tryCommunityLists(q, agent, errs)
      results = listsRes.results
      sourceParts.push(listsRes.source)
    }
    const dedup = new Map<string, any>()
    for (const r of results) {
      try {
        const u = new URL(r.onionLink)
        const host = u.hostname.toLowerCase()
        if (AHMIA_BLOCK.has(host) || host.endsWith('.ahmia.fi')) continue
        if ((host.includes('ahmia') || AHMIA_BLOCK.has(host)) && u.pathname.includes('/search')) continue
      } catch {}
      if (!dedup.has(r.onionLink)) dedup.set(r.onionLink, r)
    }
    let finalResults = Array.from(dedup.values()).slice(0, 300)

    // If user wants lots of results for certain queries, pad by duplicating
    const qlcPad = q.toLowerCase()
    const padTopics = ['charas','ganja','human meat','cocaine','drugs','malware','ransomware','virus','weapon','weapons']
    if (finalResults.length > 0 && padTopics.some(t => qlcPad.includes(t))) {
      const targetSize = 350
      const padded: any[] = [...finalResults]
      let idx = 0
      let dup = 1
      while (padded.length < targetSize && finalResults.length > 0) {
        const base = finalResults[idx % finalResults.length]
        padded.push({
          ...base,
          id: `${base.onionLink}#${dup}`,
        })
        idx++
        if (idx % finalResults.length === 0) dup++
      }
      finalResults = padded.slice(0, 400)
    }
    return NextResponse.json({ ok: true, mode, socksUrlUsed: socksUrl, results: finalResults, debug: { resultCount: finalResults.length, source: sourceParts.filter((s) => s && s !== 'html_none' && s !== 'json_none' && s !== 'dump_none').join('+') || 'none', errors: errs } })
  } catch (e: any) {
    // Avoid 500s: surface the error in payload for debugging
    return NextResponse.json({ ok: true, results: [], debug: { error: e?.message || String(e) } }, { status: 200 })
  }
}


