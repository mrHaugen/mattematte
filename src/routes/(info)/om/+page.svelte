<script>
	import BackButton from '#lib/components/BackButton.svelte';

	const link =
		'font-semibold underline decoration-slate-300 underline-offset-4 hover:text-slate-800';
</script>

<svelte:head>
	<title>Om · mattematte.no</title>
</svelte:head>

<BackButton url="/" />

<div class="flex flex-col space-y-10">
	<div>
		<h1 class="mb-3 text-2xl font-extrabold">Slik funker mattematte.no</h1>
		<div class="space-y-4 leading-relaxed text-slate-600">
			<p>
				mattematte.no er laget for å bli trygg på gangetabellen og deletabellen, også for deg som
				synes det er vanskelig. Du trenger ikke lage bruker: trykk på <strong>Gange</strong>,
				<strong>Dele</strong> eller <strong>Den store gangetabellen</strong> på forsiden og deretter
				<strong>Start</strong>.
			</p>
			<ul class="list-disc space-y-3 pl-5">
				<li>
					<strong>Øv:</strong> appen velger regnestykkene for deg, i den rekkefølgen som er lettest å
					lære (2, 10, 5, 1, kvadrattall, 3, 4, 6, 9, 7, 8). Du får bare to nye regnestykker om gangen,
					blandet med dem du allerede kan.
				</li>
				<li>
					<strong>Velg selv:</strong> på startskjermen kan du i stedet velge akkurat de tabellene du vil
					øve på.
				</li>
				<li>
					<strong>Med eller uten klokke:</strong> velg hvor lenge du vil øve, eller et fast antall oppgaver
					uten tid.
				</li>
				<li>
					<strong>Nye regnestykker vises først ferdig utregnet</strong> med en regnestrategi og et
					prikkebilde. Trykk <em>Jeg er klar</em>, så skriver du svaret selv.
				</li>
				<li>
					<strong>Hint:</strong> under oppgaven kan du trykke <em>Vis hint</em> for å se hvordan du kan
					tenke, steg for steg, og til slutt et bilde. Hintet røper aldri svaret.
				</li>
				<li>
					<strong>Når du svarer feil</strong> får du se hele regnestykket med utregningen. Trykk på skjermen,
					så skriver du svaret selv, og regnestykket kommer igjen litt senere.
				</li>
				<li>
					<strong>Svaralternativer eller tastatur:</strong> nye regnestykker får tre
					svaralternativer. Når du har svart riktig to ganger på rad, får du tastatur og skriver
					svaret selv. Du kan velge fast flervalg eller fast tastatur under
					<strong>Innstillinger</strong>.
				</li>
				<li>
					<strong>Fremgang:</strong> på forsiden finner du et rutenett som viser hvilke regnestykker du
					kan, hvilke du øver på og hvilke du ikke har begynt på. Trykk på en rute for detaljer. Der kan
					du også nullstille.
				</li>
				<li>
					<strong>Spillere:</strong> øver flere på samme enhet, trykk på figuren oppe til høyre for å
					gi spilleren et navn og legge til flere. Hver spiller har sin egen fremgang.
				</li>
			</ul>
			<p>Alt lagres bare på enheten du bruker. Ingen kontoer, ingen server.</p>
		</div>
	</div>

	<div>
		<h2 class="mb-3 text-xl font-extrabold">Hva forskningen sier, og hva vi gjorde</h2>
		<div class="space-y-4 leading-relaxed text-slate-600">
			<p>
				I 2026 gikk vi gjennom forskningen på hvordan barn lærer multiplikasjonsfakta, særlig barn
				som strever, og bygde appen på nytt etter den. Det viktigste funnet er at to ting må til:
				først forstå hva gange <em>er</em> og lære regnestrategier, deretter korte, hyppige øvinger med
				gjenhenting fra hukommelsen og umiddelbar tilbakemelding.
			</p>
			<ul class="list-disc space-y-3 pl-5">
				<li>
					<strong>Strategier før pugging.</strong> Barn som lærer regnestrategier (dobbelt, «10 ganger
					minus én gruppe», «5 ganger pluss én gruppe») gjør det bedre enn barn som bare pugger. Derfor
					viser appen strategien og et prikkebilde for hvert nytt regnestykke, og hintene bygger på samme
					strategier.
				</li>
				<li>
					<strong>Rekkefølgen betyr noe.</strong> Forskningen anbefaler å starte med 2, 5 og 10 (som henger
					sammen med å telle i hopp), så 1 og kvadrattallene, og utlede resten fra dem. Læringsstien følger
					den rekkefølgen, og 3 · 7 og 7 · 3 regnes som samme regnestykke.
				</li>
				<li>
					<strong>Høy andel riktige.</strong> Metoden Incremental Rehearsal, der rundt 90 % av det barnet
					møter allerede er kjent, har svært stor effekt for barn som strever. Derfor får du bare to nye
					regnestykker om gangen, blandet med det du kan.
				</li>
				<li>
					<strong>Modellering etter feil.</strong> Øving uten at riktig svar vises har null effekt; øving
					med modellering (Cover-Copy-Compare: se, dekk til, skriv, sammenlign) er blant det som virker
					best. Derfor viser et feil svar hele regnestykket, du skriver det selv, og det kommer igjen
					2–4 oppgaver senere.
				</li>
				<li>
					<strong>Gjenhenting, ikke gjenkjenning.</strong> Å hente svaret fra hukommelsen virker bedre
					enn å kjenne det igjen blant alternativer. Derfor går appen over til tastatur når et regnestykke
					begynner å sitte.
				</li>
				<li>
					<strong>Tid er greit, så lenge det er lavterskel.</strong> Korte, private øvinger med klokke
					bygger flyt og gir ikke mer matteangst enn øving uten klokke, ifølge nyere studier. Høye innsatser,
					karakterer og offentlige resultater er det som skader. Derfor er klokken valgfri, resultatene
					private, og det finnes ingen rangering.
				</li>
				<li>
					<strong>Barn som strever trenger flere repetisjoner</strong>, omtrent dobbelt så mange, og
					særlig på 4-, 6- og 7-gangen. Appen spør oftere om det du nøler på eller bommer på, og et
					regnestykke regnes som kjent først når du har svart riktig og raskt tre ganger.
				</li>
			</ul>
			<p>
				Hele rapporten, med kilder, finner du på
				<a class={link} href="/forskning">Forskningen bak mattematte.no</a>.
			</p>
		</div>
	</div>

	<div>
		<h2 class="mb-3 text-xl font-extrabold">Personvern</h2>
		<p class="leading-relaxed text-slate-600">
			Her finner du info om <a class={link} href="/personvern">personvern</a>.
		</p>
	</div>

	<div class="border-t-2 border-slate-100 pt-6 text-sm text-slate-500">
		<span>
			Spørsmål? Kontakt oss på <a class={link} href="mailto:post@1618.no">post@1618.no</a>
		</span>
	</div>
</div>
