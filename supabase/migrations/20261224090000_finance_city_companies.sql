-- Members of Casablanca Finance City that we did not have, or only knew by name. Read on 24 December 2026.
-- The list and the city come from casablancafinancecity.com. What each one does comes from its own site or a public page about it (SRC-50).
-- CGX, in the last row, is not a member: it was missing from the list and its facts come from cgx.ma.
-- What we could not confirm stays empty. tests/company-facts.test.ts checks every row.
insert into public.companies as c (id, name, website, careers_url, sector, about, cities, hires, logo, facts_checked_on)
select f.id, f.name, f.website, f.careers, f.sector, f.about, f.cities::text[], '{morocco}'::text[], f.logo, date '2026-12-24' from (values
  ('mastercard', 'Mastercard', 'https://www.mastercard.com/mea/en.html'::text, 'https://careers.mastercard.com/us/en/'::text, 'Finance and payments', 'Payment cards and the network behind them.', '{"Casablanca"}', '/logos/mastercard.png'::text),
  ('sap', 'SAP', 'https://www.sap.com/index.html', null, 'Software and startups', 'Business software: finance, stock, staff and data.', '{"Casablanca"}', '/logos/sap.png'),
  ('lenovo', 'Lenovo', 'https://www.lenovo.com/fr/fr/', 'https://jobs.lenovo.com/en_US/careers', 'IT services', 'Computers, tablets and servers.', '{"Casablanca"}', '/logos/lenovo.png'),
  ('cegid', 'Cegid', 'https://www.cegid.com/fr/', 'https://jobs.cegid.com/fr/', 'Software and startups', 'Business software for finance, staff and shops.', '{"Casablanca"}', '/logos/cegid.png'),
  ('finastra', 'Finastra', 'https://www.finastra.com/', 'https://www.finastra.com/careers', 'Software and startups', 'Software for banks and other financial institutions.', '{"Casablanca"}', '/logos/finastra.png'),
  ('lseg-refinitiv', 'LSEG (Refinitiv)', 'https://www.lseg.com/en', 'https://www.lseg.com/en/careers', 'Finance and payments', 'Financial data and the systems behind financial markets.', '{"Casablanca"}', '/logos/lseg-refinitiv.png'),
  ('creditinfo', 'Creditinfo', 'https://www.creditinfo.com/', null, 'Finance and payments', 'Credit data, analytics and software for lenders.', '{"Casablanca"}', '/logos/creditinfo.png'),
  ('garena', 'Garena', 'https://intl.garena.com/', 'https://careers.garena.com/global/about', 'Software and startups', 'Develops and publishes online games, such as Free Fire.', '{"Casablanca"}', '/logos/garena.png'),
  ('liferay', 'Liferay', 'https://www.liferay.com/', 'https://www.liferay.com/careers', 'Software and startups', 'Platform for company websites, portals and online shops.', '{"Casablanca"}', '/logos/liferay.png'),
  ('exclusive-networks', 'Exclusive Networks', 'https://www.exclusive-networks.com/', 'https://www.exclusive-networks.com/company/careers', 'Software and security', 'Distributes cybersecurity products and services.', '{"Casablanca"}', '/logos/exclusive-networks.png'),
  ('v-valley', 'V-Valley', 'https://www.v-valley.com/en/', 'https://www.esprinet.com/en/careers/', 'IT services', 'Distributes cloud, network and security products. Part of Esprinet.', '{"Casablanca"}', '/logos/v-valley.png'),
  ('idakto', 'iDAKTO', 'https://www.idakto.com/', null, 'Software and security', 'Digital identity for governments and banks: ID checks and wallets.', '{"Casablanca"}', '/logos/idakto.png'),
  ('lylo', 'Lylo', 'https://lylo.tv/', null, 'Media', 'Language services for film and television. Part of TransPerfect.', '{"Casablanca"}', null),
  ('kshuttle', 'kShuttle', 'https://kshuttle.io/', null, 'Software and startups', 'Software that helps companies follow their results.', '{"Casablanca"}', '/logos/kshuttle.png'),
  ('techso-group', 'Techso Group', 'https://techsogroup.com/', 'https://techsogroup.com/carrieres/', 'Software and security', 'Cybersecurity, payment security and IT systems.', '{"Casablanca"}', '/logos/techso-group.png'),
  ('2wls', '2WLS', 'https://www.2wls.com/', null, 'Software and startups', 'Loyalty programmes: apps, gift cards and rewards.', '{"Casablanca"}', '/logos/2wls.png'),
  ('netsec-design', 'Netsec Design', 'https://netsec-design.com/fr', 'https://netsec-design.com/fr/carrieres', 'IT services', 'Cybersecurity, cloud, DevOps and networks.', '{"Casablanca"}', '/logos/netsec-design.png'),
  ('phi-partners', 'Phi Partners', 'https://www.phipartners.com/', 'https://www.phipartners.com/careers/', 'IT services', 'Technology services for trading and capital markets.', '{"Casablanca"}', '/logos/phi-partners.png'),
  ('berexia', 'Berexia', 'https://berexia.com/', null, 'IT services', 'AI, blockchain and other technology projects.', '{"Casablanca"}', '/logos/berexia.png'),
  ('equancy', 'Equancy', 'https://www.equancy.com/', 'https://www.equancy.com/nous-rejoindre', 'Consulting', 'Consulting in data, AI and digital projects.', '{"Casablanca"}', '/logos/equancy.png'),
  ('the-hashgraph-group', 'The Hashgraph Group', 'https://www.hashgraph-group.com/', null, 'Software and startups', 'Builds and funds projects on the Hedera blockchain network.', '{"Casablanca"}', '/logos/the-hashgraph-group.png'),
  ('equans', 'Equans', 'https://www.equans.com/', null, 'Engineering', 'Electrical, cooling, building and digital services. Part of Bouygues.', '{"Casablanca"}', '/logos/equans.png'),
  ('unionpay-international', 'UnionPay International', 'https://www.unionpayintl.com/en/', null, 'Finance and payments', 'International branch of the Chinese card network UnionPay.', '{"Casablanca"}', null),
  ('standard-chartered', 'Standard Chartered', 'https://www.sc.com/en/', 'https://www.sc.com/en/global-careers/', 'Finance and payments', 'International bank, active in Asia, Africa and the Middle East.', '{"Casablanca"}', '/logos/standard-chartered.png'),
  ('commerzbank', 'Commerzbank', 'https://www.commerzbank.de/group/', 'https://www.commerzbank.de/group/careers/', 'Finance and payments', 'German bank.', '{"Casablanca"}', '/logos/commerzbank.png'),
  ('bank-of-china', 'Bank of China', 'https://www.boc.cn/en/', null, 'Finance and payments', 'Chinese bank.', '{"Casablanca"}', null),
  ('coface', 'Coface', 'https://www.coface.com/', 'https://www.coface.com/careers', 'Finance and payments', 'Insurance for companies against unpaid bills.', '{"Casablanca"}', '/logos/coface.png'),
  ('scor', 'SCOR', 'https://www.scor.com/en', 'https://www.scor.com/en/careers/you-us', 'Finance and payments', 'Reinsurance: insurance for insurance companies.', '{"Casablanca"}', '/logos/scor.png'),
  ('lloyd-s', 'Lloyd''s', 'https://www.lloyds.com/', 'https://www.lloyds.com/about-lloyds/careers', 'Finance and payments', 'Insurance market where many insurers share large risks.', '{"Casablanca"}', '/logos/lloyd-s.png'),
  ('atlantic-re', 'Atlantic Re', 'https://www.atlanticre.ma/', 'https://www.atlanticre.ma/opportunites-de-carrieres/', 'Finance and payments', 'Moroccan reinsurance company of the CDG group.', '{"Casablanca"}', '/logos/atlantic-re.png'),
  ('lockton', 'Lockton', 'https://global.lockton.com/ma/en', null, 'Finance and payments', 'Insurance and risk management services for companies.', '{"Casablanca"}', '/logos/lockton.png'),
  ('roland-berger', 'Roland Berger', 'https://www.rolandberger.com/en', 'https://www.rolandberger.com/en/join/join-us/overview', 'Consulting', 'Management consulting.', '{"Casablanca"}', '/logos/roland-berger.png'),
  ('arthur-d-little', 'Arthur D. Little', 'https://www.adlittle.com/en', 'https://www.adlittle.com/en/careers', 'Consulting', 'Consulting in strategy, technology and innovation.', '{"Casablanca"}', '/logos/arthur-d-little.png'),
  ('sia', 'Sia', 'https://www.sia-partners.com/en', 'https://www.sia-partners.com/en/join-us', 'Consulting', 'Consulting in management, strategy and AI.', '{"Casablanca"}', null),
  ('accuracy', 'Accuracy', 'https://www.accuracy.com/', 'https://www.accuracy.com/careers', 'Consulting', 'Financial advice for company leaders.', '{"Casablanca"}', '/logos/accuracy.png'),
  ('ailancy', 'Ailancy', 'https://ailancyadvisory.com/', 'https://ailancyadvisory.com/rejoignez-nous/', 'Consulting', 'Consulting for banks and insurers.', '{"Casablanca"}', '/logos/ailancy.png'),
  ('tactis', 'Tactis', 'https://www.tactis.fr/', 'https://www.tactis.fr/nous-rejoindre/', 'Consulting', 'Consulting on digital networks and connected cities.', '{"Casablanca"}', '/logos/tactis.png'),
  ('certi-trust', 'Certi-Trust', 'https://www.certi-trust.com/', null, 'Consulting', 'Checks and certifies companies: ISO 27001, ISO 9001 and more.', '{"Casablanca"}', '/logos/certi-trust.png'),
  ('finactu', 'Finactu', 'https://finactu.com/en/home-3/', 'https://finactu.com/evolution-de-carriere-chez-finactu/', 'Consulting', 'Consulting for large organisations in Africa.', '{"Casablanca"}', '/logos/finactu.png'),
  ('ge-aerospace', 'GE Aerospace', 'https://www.geaerospace.com/', 'https://careers.geaerospace.com/global/en', 'Aerospace', 'Aircraft engines and systems.', '{"Casablanca"}', '/logos/ge-aerospace.png'),
  ('hankook', 'Hankook', 'https://www.hankooktire.com/global/en/home.html', null, 'Automotive and industry', 'Tyres for cars and trucks.', '{"Casablanca"}', '/logos/hankook.png'),
  ('motul', 'Motul', 'https://www.motul.com/fr-MA', 'https://motul-recrute.talent-soft.com/accueil.aspx?LCID=1036', 'Automotive and industry', 'Engine oils and lubricants.', '{"Casablanca"}', '/logos/motul.png'),
  ('geodis', 'GEODIS', 'https://geodis.com/fr', 'https://geodis.com/career', 'Transport and logistics', 'Transport and logistics for companies.', '{"Casablanca"}', '/logos/geodis.png'),
  ('egis', 'Egis', 'https://www.egis-group.com/', 'https://jobs.egis-group.com/', 'Engineering', 'Engineering and operation of roads, transport and buildings.', '{"Casablanca"}', '/logos/egis.png'),
  ('agl', 'AGL (Africa Global Logistics)', 'https://www.aglgroup.com/', 'https://acareerbyagl.talent-soft.com/accueil.aspx?lcid=1036', 'Transport and logistics', 'Logistics and transport in 47 African countries.', '{"Casablanca"}', null),
  ('marubeni', 'Marubeni', 'https://www.marubeni.com/en/', null, 'Automotive and industry', 'Japanese trading and investment group.', '{"Casablanca"}', null),
  ('sumitomo-corporation', 'Sumitomo Corporation', 'https://www.sumitomocorp.com/en/jp/', null, 'Automotive and industry', 'Japanese trading group.', '{"Casablanca"}', null),
  ('posco-international', 'POSCO International', 'https://www.poscointl.com/eng/', 'https://www.poscointl.com/eng/talent', 'Automotive and industry', 'International trading company of the POSCO group.', '{"Casablanca"}', '/logos/posco-international.png'),
  ('sabic', 'SABIC', 'https://www.sabic.com/en', null, 'Automotive and industry', 'Chemicals and plastics for industry.', '{"Casablanca"}', null),
  ('megger', 'Megger', 'https://www.megger.com/en', null, 'Energy and environment', 'Testing equipment for electricity networks and motors.', '{"Casablanca"}', null),
  ('tetra-pak', 'Tetra Pak', 'https://www.tetrapak.com/', null, 'Food and agriculture', 'Machines and packaging for food and drinks.', '{"Casablanca"}', null),
  ('philip-morris-international', 'Philip Morris International', 'https://www.pmi.com/', 'https://www.pmi.com/careers/overview', 'Retail and consumer', 'Cigarettes and smoke-free products.', '{"Casablanca"}', '/logos/philip-morris-international.png'),
  ('jti', 'JTI (Japan Tobacco International)', 'https://www.jti.com/en', null, 'Retail and consumer', 'Tobacco and nicotine products.', '{"Casablanca"}', '/logos/jti.png'),
  ('galderma', 'Galderma', 'https://www.galderma.com/', 'https://www.galderma.com/careers', 'Health', 'Skin care and skin medicines.', '{"Casablanca"}', '/logos/galderma.png'),
  ('synhelion', 'Synhelion', 'https://synhelion.com/', 'https://synhelion.com/about/careers', 'Energy and environment', 'Renewable fuels for transport.', '{"Casablanca"}', null),
  ('butec', 'Butec', 'https://www.butec.com/', null, 'Engineering', 'Builds power, water and industrial projects.', '{"Casablanca"}', null),
  ('cmgp-cas', 'CMGP.CAS', 'https://cmgp-cas.com/', null, 'Food and agriculture', 'Irrigation, water and solar energy for farms.', '{"Casablanca"}', '/logos/cmgp-cas.png'),
  ('sowit', 'SOWIT', null, null, 'Food and agriculture', 'Advice for farmers from satellite and drone images.', '{"Casablanca"}', '/logos/sowit.png'),
  ('yakeey', 'Yakeey', 'https://yakeey.com/', null, 'Construction and property', 'Website and advisers to buy, sell or rent a home.', '{"Casablanca"}', '/logos/yakeey.png'),
  ('s2m', 'S2M', null, null, 'Finance and payments', 'Electronic payment software and cards for banks and companies.', '{"Casablanca"}', null),
  ('paylogic', 'Paylogic', 'https://pay-logic.com/', null, 'Finance and payments', 'Electronic payment platform.', '{"Casablanca"}', null),
  ('cgx', 'CGX', 'https://cgx.ma/en/', null, 'Software and startups', 'Web and mobile apps, AI tools, video and photo production.', '{"Casablanca"}', '/logos/cgx.png')
) as f (id, name, website, careers, sector, about, cities, logo)
on conflict (id) do update set website = excluded.website, careers_url = excluded.careers_url, sector = excluded.sector, about = excluded.about,
  cities = excluded.cities, hires = excluded.hires, logo = coalesce(c.logo, excluded.logo), facts_checked_on = excluded.facts_checked_on
  where c.facts_checked_on is null and not c.is_fictional; -- a company somebody already checked keeps its facts

-- Other names of the same employer, so nobody adds it twice.
insert into public.company_aliases (alias, company_id)
select a.alias, a.company_id from (values ('refinitiv', 'lseg-refinitiv'), ('lseg', 'lseg-refinitiv'), ('sia partners', 'sia'), ('africa global logistics', 'agl'), ('agl', 'agl'), ('japan tobacco international', 'jti'), ('jti', 'jti'),
  ('philip morris', 'philip-morris-international'), ('majorel', 'teleperformance-tp'), ('lafargeholcim', 'holcim-maroc'), ('bcp international', 'banque-populaire-bcp')) as a (alias, company_id)
where exists (select 1 from public.companies c where c.id = a.company_id) on conflict do nothing;
