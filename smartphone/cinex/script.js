// Toggle behavior for Doppio panel and arrow state
let savedPanelTemplate = null;
let savedSummaryForm = null;

function appendPurchaseNumber(container) {
	const purchaseDetails = window._cinexPurchaseDetails || (window._cinexPurchaseDetails = {});
	if (!purchaseDetails.purchaseNumber) {
		const randomPart = window.crypto && typeof window.crypto.randomUUID === 'function'
			? window.crypto.randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase()
			: Math.random().toString(36).slice(2, 7).toUpperCase();
		const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
		purchaseDetails.purchaseNumber = `CNX-${datePart}-${randomPart}`;
	}

	const label = document.createElement('strong');
	label.textContent = 'N° de Compra:';
	const value = document.createElement('span');
	value.textContent = purchaseDetails.purchaseNumber;
	container.append(label, value);
}

function renderAccountPurchaseHistory(container) {
	const history = window._cinexPurchaseHistory || [];
	container.replaceChildren();
	container.hidden = history.length === 0;
	if (!history.length) return;

	history.forEach(purchase => {
		const item = document.createElement('article');
		item.style.cssText = 'padding:10px 12px;border-bottom:1px solid rgba(0,0,0,0.15);display:flex;align-items:center;justify-content:space-between;gap:12px;';
		const title = document.createElement('button');
		title.type = 'button';
		title.textContent = purchase.movie || 'Compra de entradas';
		title.style.cssText = 'padding:0;border:0;background:none;color:#005a96;font:inherit;font-weight:700;text-align:left;text-decoration:underline;cursor:pointer;min-width:0;';
		title.addEventListener('click', () => showAccountPurchaseDetails(purchase));
		const date = document.createElement('time');
		date.textContent = purchase.date || '';
		date.style.cssText = 'flex:0 0 auto;text-align:right;font-size:0.9em;';
		item.append(title, date);
		container.appendChild(item);
	});
}

function showAccountPurchaseDetails(purchase) {
	const overlay = document.createElement('div');
	overlay.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:rgba(0,0,0,0.72);';
	overlay.addEventListener('click', event => {
		if (event.target === overlay) overlay.remove();
	});

	const dialog = document.createElement('section');
	dialog.setAttribute('role', 'dialog');
	dialog.setAttribute('aria-modal', 'true');
	dialog.setAttribute('aria-label', `Compra de ${purchase.movie || 'entradas'}`);
	dialog.style.cssText = 'width:min(100%,420px);max-height:100%;overflow-y:auto;box-sizing:border-box;padding:20px;background:#fff;color:#222;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,0.35);';

	const heading = document.createElement('h2');
	heading.textContent = purchase.movie || 'Compra de entradas';
	heading.style.cssText = 'margin:0 0 16px;color:#005a96;font-size:1.15rem;';
	dialog.appendChild(heading);

	[
		['N° de Compra', purchase.purchaseNumber],
		['Fecha', purchase.date],
		['Cine', purchase.cinema],
		['Formato', purchase.format],
		['Sala', purchase.room],
		['Función', purchase.showtime],
		['Asientos', purchase.seats],
		['Entradas', purchase.ticketCount],
		['Total', purchase.total]
	].filter(([, value]) => value).forEach(([labelText, value]) => {
		const row = document.createElement('p');
		row.style.cssText = 'display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:8px;margin:8px 0;overflow-wrap:anywhere;';
		const label = document.createElement('strong');
		label.textContent = `${labelText}:`;
		const detail = document.createElement('span');
		detail.textContent = value;
		row.append(label, detail);
		dialog.appendChild(row);
	});

	const closeButton = document.createElement('button');
	closeButton.type = 'button';
	closeButton.textContent = 'Cerrar';
	closeButton.style.cssText = 'display:block;margin:18px 0 0 auto;padding:8px 16px;border:0;border-radius:4px;background:#27aae1;color:#fff;font:inherit;cursor:pointer;';
	closeButton.addEventListener('click', () => overlay.remove());
	dialog.appendChild(closeButton);
	overlay.appendChild(dialog);
	document.body.appendChild(overlay);
	closeButton.focus();
}

function createAccountEditButton(container, actionLabel) {
	const button = document.createElement('button');
	button.type = 'button';
	button.textContent = actionLabel;
	button.style.cssText = 'grid-column:1 / -1;justify-self:center;margin-top:4px;padding:7px 16px;border:0;border-radius:4px;background:#27aae1;color:#fff;font:inherit;cursor:pointer;';
	const controls = Array.from(container.querySelectorAll('input, select'));
	controls.forEach(control => {
		control.disabled = true;
		control.style.backgroundColor = '#e1e4e6';
		control.style.color = '#606468';
		control.style.cursor = 'default';
		control.style.opacity = '0.8';
	});
	button.addEventListener('click', () => {
		const isDisabled = controls.every(control => control.disabled);
		controls.forEach(control => {
			control.disabled = !isDisabled;
			control.style.backgroundColor = isDisabled ? '#fff' : '#e1e4e6';
			control.style.color = isDisabled ? '#222' : '#606468';
			control.style.cursor = isDisabled ? 'text' : 'default';
			control.style.opacity = isDisabled ? '1' : '0.8';
		});
		container.querySelectorAll('.account-password-toggle').forEach(toggle => {
			const passwordInput = container.querySelector('input[name="accountPassword"]');
			toggle.hidden = !isDisabled;
			toggle.style.display = isDisabled ? 'inline-flex' : 'none';
			if (!isDisabled && passwordInput) {
				passwordInput.type = 'password';
				toggle.setAttribute('aria-label', 'Mostrar contraseña');
				toggle.title = 'Mostrar contraseña';
				toggle.innerHTML = '<i class="fa fa-lock" aria-hidden="true"></i>';
			}
		});
		button.textContent = isDisabled ? 'Guardar' : actionLabel;
		if (isDisabled && controls[0]) controls[0].focus();
	});
	container.appendChild(button);
	return button;
}

function recordCompletedPurchase() {
	const details = window._cinexPurchaseDetails || {};
	const history = window._cinexPurchaseHistory || (window._cinexPurchaseHistory = []);
	const purchaseNumber = details.purchaseNumber || `CNX-${Date.now()}`;
	if (history.some(purchase => purchase.purchaseNumber === purchaseNumber)) return;

	const seatPanel = document.getElementById('asientos-panel');
	const readSummary = selector => seatPanel?.querySelector(selector)?.textContent.trim() || '';
	const total = readSummary('#a-pagar');
	history.unshift({
		purchaseNumber,
		date: new Date().toLocaleDateString('es-VE'),
		movie: details.movie || 'Película',
		cinema: details.cinema || 'Cine',
		format: details.format || '',
		room: details.room || '',
		showtime: details.showtime || '',
		seats: readSummary('#asientos-butacas'),
		ticketCount: readSummary('#asientos-cantidad'),
		total
	});

	document.querySelectorAll('#account-purchase-history').forEach(renderAccountPurchaseHistory);
}

const roomSeatLayout = {
	1: { columns: [1, 10], rows: ['E'] },
	2: { columns: [1, 8, 14], rows: ['G'] },
	3: { columns: [1, 6, 11, 16], rows: ['F'] },
	4: { columns: [1, 5, 12, 16], rows: ['D', 'J'] },
	5: { columns: [1, 8, 16], rows: ['C', 'H'] },
	6: { columns: [1, 6, 11, 16], rows: ['E', 'J'] }
};

function createRoomSeatMap(roomNumber) {
	const layout = roomSeatLayout[roomNumber];
	if (!layout) throw new Error(`No existe la configuración de la sala ${roomNumber}.`);

	const seats = [];
	for (const row of 'MLKJIHGFEDCBA') {
		for (let number = 1; number <= 16; number++) {
			const isRoomFourSeatException = roomNumber === 4
				&& [5, 12].includes(number)
				&& 'EFGHI'.includes(row);
			const isRoomFourAisle = roomNumber === 4
				&& number === 9
				&& 'EFGHI'.includes(row);
			const isAisleColumn = layout.columns.includes(number)
				&& !(roomNumber === 3 && number === 6 && 'ABCDE'.includes(row))
				&& !(roomNumber === 5 && [1, 16].includes(number) && 'ABDEFGIJKLM'.includes(row))
				&& !(roomNumber === 3 && number === 16 && row !== 'F')
				&& !(roomNumber === 4 && number === 16 && 'ABCEFGHIKLM'.includes(row))
				&& !(roomNumber === 6 && number === 11 && 'ABCDFGHIKLM'.includes(row))
				&& !(roomNumber === 6 && number === 16 && 'ABCDFGHIKLM'.includes(row))
				&& !(roomNumber === 2 && number === 14 && 'ABCDEF'.includes(row))
				&& !isRoomFourSeatException;
			if (
				(roomNumber === 5 && number === 15 && 'DEFGIJKLM'.includes(row))
				|| (roomNumber === 6 && number === 15)
				|| isAisleColumn
				|| isRoomFourAisle
				|| layout.rows.includes(row)
			) continue;
			seats.push({ row, number, occupied: Math.random() < 0.15 });
		}
	}
	if (roomNumber === 3) {
		for (const row of 'MLKJIHGFEDCBA') {
			if (row !== 'F') seats.push({ row, number: 17, occupied: Math.random() < 0.15 });
		}
	}
	if (roomNumber === 4) {
		for (const row of 'ABCEFGHIKLM') {
			seats.push({ row, number: 17, occupied: Math.random() < 0.15 });
		}
	}
	if (roomNumber === 6) {
		for (const row of 'ABCDFGHIKLM') {
			seats.push({ row, number: 17, occupied: Math.random() < 0.15 });
		}
	}
	if (roomNumber === 5) {
		for (const row of 'DEFGIJKLM') {
			seats.push({ row, number: 17, occupied: Math.random() < 0.15 });
		}
	}
	return seats;
}

const movieSynopses = {
	'Avengers: Age of Ultron': 'Cuando Tony Stark intenta reactivar un programa de defensa global, una inteligencia artificial llamada Ultron desarrolla sus propios planes para proteger el planeta: eliminar a la humanidad. Los Vengadores vuelven a reunirse y reciben ayuda inesperada de Wanda y Pietro Maximoff, dos hermanos con poderes extraordinarios. La batalla los lleva a Sokovia, donde Ultron pretende levantar una ciudad entera y hacerla caer para provocar una extinción masiva. El equipo logra detenerlo y rescatar a sus habitantes, aunque la victoria deja profundas consecuencias: nace Vision, Hulk desaparece y los Vengadores deben replantearse su futuro.',
	'Inside Out': 'Riley se muda con su familia a San Francisco y trata de adaptarse a una vida nueva mientras sus emociones —Alegría, Tristeza, Temor, Desagrado e Ira— intentan guiarla desde el centro de control de su mente. Cuando Alegría y Tristeza quedan lejos de la sede, recorren los recuerdos, sueños e ideas que forman el mundo interior de Riley para encontrar el camino de vuelta. Durante el viaje, Alegría comprende que la tristeza también es necesaria: permite pedir ayuda, expresar lo que se siente y recibir consuelo. Riley finalmente comparte con sus padres cuánto extraña su antigua vida, y juntos comienzan a construir nuevos recuerdos.',
	'Jurassic World': 'En la isla Nublar funciona Jurassic World, un parque temático lleno de dinosaurios que atrae visitantes de todo el mundo. Para mantener el interés del público, sus responsables crean al Indominus rex, un híbrido genéticamente modificado que escapa de su recinto y amenaza a toda la isla. Claire, encargada del parque, busca a sus sobrinos desaparecidos, mientras el especialista en dinosaurios Owen Grady intenta contener a la criatura y proteger a los visitantes. La fuga provoca el caos y obliga a recurrir a los velociraptores entrenados por Owen. Cuando los planes fallan, los supervivientes liberan a un T. rex para enfrentarlo al híbrido; la intervención de un mosasaurio pone fin al ataque y los evacuados abandonan la isla.',
	'Mad Max: Fury Road': 'En un mundo desértico y devastado, Max Rockatansky es capturado por los guerreros de Immortan Joe y utilizado como donante de sangre. La imperator Furiosa aprovecha un viaje de abastecimiento para escapar con un grupo de mujeres cautivas que Joe mantiene prisioneras. Max logra liberarse y termina unido a la fuga, perseguida por el ejército del tirano a través del desierto. La búsqueda de un refugio seguro resulta inútil y el grupo decide volver a la Ciudadela, donde la población vive sometida al control de Joe. Tras una persecución decisiva, Max y sus compañeras derrotan al gobernante y abren la posibilidad de que la comunidad recupere el agua y el poder.',
	'Minions': 'Los Minions han buscado durante siglos servir al villano más temible, pero sus torpezas los dejan sin líder y sumidos en la tristeza. Kevin decide salir a buscar un nuevo jefe y se marcha con Stuart y Bob. En una convención de villanos conocen a Scarlet Overkill, quien los contrata para robar la corona real de Inglaterra junto con su esposo Herb. La misión los conduce a Londres y acaba enfrentándolos a una conspiración de Scarlet para convertirse en reina. Separados y en peligro, los tres amigos descubren que pueden apoyarse entre sí; finalmente frustran el plan, ayudan a salvar a la familia real y encuentran a un joven Gru, cuyo encuentro anuncia una nueva etapa para la tribu.',
	'Mission Impossible (Rogue Nation)': 'Después de que el FMI sea disuelto y sus agentes queden bajo sospecha, Ethan Hunt continúa investigando a una organización clandestina conocida como el Sindicato. Sin apoyo oficial, intenta demostrar que el grupo existe y detener sus operaciones, mientras la CIA lo persigue. Ilsa Faust, una agente británica infiltrada, aparece como aliada y adversaria a la vez, y sus lealtades no son fáciles de descifrar. Ethan reúne a Benji, Luther y Brandt para desmantelar la red y descubrir quién la dirige. La investigación culmina en una operación de alto riesgo que expone al responsable del Sindicato; el equipo logra capturarlo y el FMI es restablecido.',
	'Pixels': 'Una cápsula con videojuegos clásicos es enviada al espacio como mensaje amistoso, pero una civilización extraterrestre interpreta las imágenes como una declaración de guerra. Años después, los alienígenas atacan la Tierra usando personajes y reglas de videojuegos arcade como armas. El presidente recurre a Sam Brenner y a sus antiguos compañeros de competencias, expertos en esos juegos, para defender el planeta. Cada enfrentamiento reproduce un desafío conocido y deja claro que los invasores solo aceptarán la derrota dentro de sus propias reglas. El grupo supera los niveles, rescata a los rehenes y vence al jefe final, evitando que los ataques conviertan la Tierra en un campo de juego destruido.',
	'The Visit': 'Becca y Tyler, dos hermanos que nunca han conocido a sus abuelos maternos, pasan una semana con ellos en una granja mientras su madre viaja. Sus abuelos parecen amables, pero imponen reglas extrañas y actúan de manera cada vez más inquietante, especialmente durante la noche. Becca documenta la visita para acercar a la familia, y Tyler intenta mantener el ánimo con humor, aunque ambos empiezan a temer que algo anda mal. Al investigar, descubren que la pareja no son sus abuelos, sino pacientes fugados que los asesinaron y ocuparon su lugar. Los niños luchan por escapar y consiguen defenderse de los impostores. Después, regresan con su madre y encuentran una oportunidad para hablar del dolor que había separado a la familia.'
};

const movieVenezuelaReleaseDates = {
	'Avengers: Age of Ultron': '01/05/2015',
	'Inside Out': '19/06/2015',
	'Jurassic World': '12/06/2015',
	'Mad Max: Fury Road': '15/05/2015',
	'Minions': '10/07/2015',
	'Mission Impossible (Rogue Nation)': '31/07/2015',
	'Pixels': '23/07/2015',
	'The Visit': '20/11/2015',
	'The Revenant': '29/01/2016',
	'Brooklyn': 'Febrero de 2016',
	'Cinderella': '13/03/2015',
	'Creed': '29/01/2016',
	'Crimson Peak': '16/10/2015',
	'Ex_Machina': 'Septiembre de 2015',
	'Sicario': '16/10/2015',
	'Spectre': '06/11/2015',
	'Spotlight': '19/02/2016',
	'Straight Outta Compton': 'Noviembre de 2015',
	'The Big Short': '22/01/2016',
	'The Hateful Eight': '08/01/2016'
};

Object.assign(movieSynopses, {
	'The Revenant': 'En la frontera norteamericana del siglo XIX, el explorador Hugh Glass resulta gravemente herido por un oso durante una expedición. Sus compañeros lo abandonan al cuidado de su hijo Hawk y del trampero John Fitzgerald. Cuando Fitzgerald traiciona a Glass y Hawk muere, el explorador queda solo en un territorio helado. Impulsado por el deseo de sobrevivir y exigir justicia, Glass atraviesa ríos, bosques y llanuras mientras enfrenta el hambre, el frío y los peligros de la naturaleza. En el camino recibe ayuda inesperada y debe decidir qué significa realmente vengarse. Su travesía culmina en un enfrentamiento que deja el juicio final en manos de quienes lo persiguen.',
	'Brooklyn': 'Eilis Lacey deja su pequeño pueblo irlandés para buscar oportunidades en Brooklyn. Allí encuentra trabajo, amistades y una relación con Tony, y poco a poco empieza a sentirse en casa. La noticia de una pérdida familiar la obliga a regresar temporalmente a Irlanda, donde la reciben con afecto y aparecen nuevas posibilidades, incluida una relación con Jim Farrell. Dividida entre la vida que dejó y la que ha construido, Eilis debe decidir dónde pertenece y asumir las consecuencias de esa elección. Su decisión final le permite abrazar su independencia y regresar al futuro que eligió.',
	'Cinderella': 'Tras la muerte de su padre, Ella queda a merced de su madrastra y sus dos hermanastras, quienes la relegan a las tareas más duras y la llaman Cenicienta. Aunque atraviesa momentos difíciles, mantiene la bondad que le enseñaron sus padres. En el bosque conoce al príncipe Kit, que la invita al baile real sin saber quién es ella. Cuando su madrastra le impide asistir, una misteriosa hada madrina transforma una calabaza y sus harapos para que pueda llegar al palacio, con la condición de regresar antes de la medianoche. El encuentro deja una zapatilla de cristal como única pista. Kit la busca por todo el reino y, cuando finalmente la encuentra, ambos pueden comenzar una vida juntos.',
	'Creed': 'Adonis Johnson, hijo del legendario campeón Apollo Creed, decide convertirse en boxeador y viaja a Filadelfia para pedirle al retirado Rocky Balboa que lo entrene. Rocky acepta ayudarlo a desarrollar su técnica y a enfrentar el peso de su apellido, mientras Adonis busca abrirse camino por mérito propio. El joven consigue una oportunidad de combatir contra el campeón mundial, pero antes debe demostrar que puede resistir la presión y definir qué clase de hombre quiere ser. El entrenamiento fortalece el vínculo entre ambos y la pelea decisiva se convierte en una prueba de carácter para el aprendiz y su mentor.',
	'Crimson Peak': 'La escritora Edith Cushing se casa con Thomas Sharpe y se muda a la antigua mansión familiar de él, en Inglaterra. Allí la reciben Thomas y su hermana Lucille, en un edificio deteriorado que parece guardar secretos en cada pasillo. La arcilla roja de la colina tiñe la nieve y las apariciones que Edith ve la convencen de que la casa oculta algo más que recuerdos. Mientras investiga el pasado de los Sharpe, descubre una serie de muertes y engaños relacionados con la mansión. Edith deberá distinguir entre las advertencias sobrenaturales y las amenazas humanas para escapar de un plan que pone su vida en peligro.',
	'Ex_Machina': 'Caleb, un joven programador, gana la oportunidad de visitar la apartada residencia de Nathan, el director de su empresa. Allí conoce a Ava, una inteligencia artificial con apariencia humana, y participa en conversaciones para evaluar si su mente demuestra conciencia propia. A medida que Caleb se acerca a Ava, empieza a desconfiar de los métodos de Nathan y de los límites de la prueba. Ava le revela que teme al encierro y le pide ayuda para escapar. La tensión crece cuando los sistemas de seguridad fallan y cada personaje intenta controlar la situación. Caleb debe decidir en quién confiar, mientras Ava pone a prueba la diferencia entre inteligencia, libertad y manipulación.',
	'Sicario': 'Kate Macer, agente del FBI, es reclutada para una operación secreta contra un poderoso cartel de drogas en la frontera entre Estados Unidos y México. Se une a un equipo dirigido por Matt Graver y el enigmático Alejandro, cuyas verdaderas motivaciones no están claras. Las incursiones y los interrogatorios revelan que la misión opera fuera de los procedimientos que Kate considera aceptables. A medida que la violencia aumenta, ella intenta comprender quién dicta las reglas y cuál es el objetivo real de la operación. La investigación la conduce a enfrentarse a decisiones morales difíciles y a un sistema donde la justicia y la venganza se confunden.',
	'Spectre': 'Una pista del pasado de James Bond lo conduce a una misión independiente que descubre la existencia de Spectre, una organización clandestina con conexiones en todo el mundo. Mientras M lucha contra una iniciativa que amenaza con reemplazar a los agentes tradicionales por vigilancia global, Bond sigue el rastro de la red junto a Madeleine Swann. Las pruebas conectan a Spectre con enemigos y acontecimientos de misiones anteriores. Bond debe detener al líder de la organización antes de que use sus recursos para controlar información y perseguir a sus adversarios. La operación pone a prueba la confianza entre los aliados y obliga a Bond a decidir qué futuro desea fuera del servicio.',
	'Spotlight': 'Un equipo de periodistas de investigación del periódico The Boston Globe comienza a examinar denuncias de abuso sexual cometidas por sacerdotes y la manera en que las autoridades de la Iglesia las gestionaron. A medida que entrevistan a sobrevivientes, revisan archivos y siguen documentos judiciales, descubren que los casos no son aislados y que durante años se trasladó a sacerdotes acusados entre parroquias. La investigación enfrenta obstáculos legales y la resistencia de instituciones influyentes, pero el equipo continúa verificando cada dato antes de publicar. Su trabajo revela el alcance del encubrimiento, da voz a quienes fueron ignorados y provoca un debate público sobre la responsabilidad y la transparencia.',
	'Straight Outta Compton': 'A mediados de los años ochenta, los amigos Eazy-E, Dr. Dre, Ice Cube, MC Ren y DJ Yella comienzan a crear música sobre la vida en Compton, California. Como N.W.A., llevan al público relatos directos de su comunidad y alcanzan una popularidad que transforma el hip-hop y provoca controversia. El éxito trae contratos, presión de la industria y desacuerdos sobre el dinero y el control creativo. Los integrantes toman caminos distintos mientras sus relaciones se tensan, pero el impacto de su música continúa creciendo. La historia sigue su ascenso, las disputas que los separan y el reencuentro que les permite reconocer la huella que dejaron.',
	'The Big Short': 'A comienzos de los años 2000, varios inversores observan señales de que el mercado inmobiliario estadounidense está sostenido por préstamos de alto riesgo y productos financieros poco transparentes. Michael Burry, Jared Vennett, Mark Baum y el equipo de Charlie Geller y Jamie Shipley investigan esos instrumentos y apuestan contra el mercado, aunque bancos y operadores creen que la vivienda seguirá subiendo. Mientras el sistema parece prosperar, los inversores descubren que las advertencias son ignoradas y que la crisis afectará a millones de personas. Cuando la burbuja finalmente estalla, sus apuestas resultan acertadas, pero la ganancia no elimina el costo humano de la catástrofe financiera.',
	'The Hateful Eight': 'Años después de la Guerra Civil, el cazarrecompensas John Ruth viaja con su prisionera Daisy Domergue hacia Red Rock. Una tormenta de nieve obliga al grupo a refugiarse en una posada aislada, donde ya esperan varios desconocidos, entre ellos otro cazarrecompensas, un antiguo soldado y un hombre que afirma ser el nuevo sheriff. Las identidades y las historias de los presentes generan desconfianza, y pronto queda claro que algunos esconden un plan para liberar a Daisy. Cuando la tensión estalla, los viajeros quedan atrapados en un juego de engaños y violencia. Cada revelación transforma la alianza entre ellos y convierte la supervivencia en una cuestión de astucia y lealtad.'
});

function openMovieSynopsis(title, imageSrc, returnFocus) {
	const device = document.querySelector('.device');
	const header = device && device.querySelector('header');
	const footer = device && device.querySelector('.device-footer');
	if (!device || !header || !footer) {
		console.error('No se pudo abrir la sinopsis: falta el contenedor de la aplicación.');
		return;
	}

	const existingDialog = document.getElementById('movie-synopsis-dialog');
	if (existingDialog) existingDialog.remove();
	const backButton = document.getElementById('backBtn');
	const previousBackDisplay = backButton && backButton.style.display;
	const previousBackAriaHidden = backButton && backButton.getAttribute('aria-hidden');
	if (backButton) {
		backButton.style.display = 'none';
		backButton.setAttribute('aria-hidden', 'true');
	}

	const deviceRect = device.getBoundingClientRect();
	const headerRect = header.getBoundingClientRect();
	const footerRect = footer.getBoundingClientRect();
	const scaleY = device.offsetHeight / (deviceRect.height || device.offsetHeight);
	const dialog = document.createElement('section');
	dialog.id = 'movie-synopsis-dialog';
	dialog.setAttribute('role', 'dialog');
	dialog.setAttribute('aria-modal', 'true');
	dialog.setAttribute('aria-label', `Sinopsis de ${title}`);
	dialog.tabIndex = -1;
	dialog.style.cssText = `position:absolute;top:${Math.max(0, (headerRect.bottom - deviceRect.top) * scaleY)}px;bottom:${(deviceRect.bottom - footerRect.top) * scaleY}px;left:0;right:0;z-index:160;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:12px 0;background:#fff;color:#222;overflow:hidden;`;

	const content = document.createElement('div');
	content.style.cssText = 'min-height:0;flex:1;display:flex;flex-direction:column;align-items:stretch;gap:10px;overflow-y:auto;padding:0 14px 12px;box-sizing:border-box;';

	const poster = document.createElement('img');
	poster.src = imageSrc;
	poster.alt = `Portada de ${title}`;
	poster.style.cssText = 'display:block;align-self:center;width:auto;max-width:90%;max-height:50%;object-fit:contain;border-radius:6px;flex:0 0 auto;';

	const heading = document.createElement('h2');
	heading.textContent = title;
	heading.style.cssText = 'width:100%;margin:0;color:#005a96;font-size:1.1rem;text-align:center;';

	const releaseDate = document.createElement('p');
	releaseDate.style.cssText = 'width:100%;margin:0;text-align:center;font-size:0.88rem;line-height:1.35;';
	const releaseDateLabel = document.createElement('strong');
	releaseDateLabel.textContent = 'Fecha de estreno: ';
	const releaseDateValue = document.createElement('span');
	releaseDateValue.textContent = movieVenezuelaReleaseDates[title] || 'No disponible';
	releaseDate.append(releaseDateLabel, releaseDateValue);

	const synopsisHeading = document.createElement('h3');
	synopsisHeading.textContent = 'Sinopsis';
	synopsisHeading.style.cssText = 'width:100%;margin:0;font-size:1rem;';

	const synopsisText = movieSynopses[title] || 'La sinopsis de esta película no está disponible.';
	const synopsisSentences = synopsisText.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚ])/u);
	for (let index = 0; index < synopsisSentences.length; index += 2) {
		const paragraph = document.createElement('p');
		paragraph.textContent = synopsisSentences.slice(index, index + 2).join(' ');
		paragraph.style.cssText = 'width:100%;margin:0 0 12px;font-size:0.92rem;line-height:1.55;text-align:justify;white-space:normal;';
		content.appendChild(paragraph);
	}
	content.prepend(poster, heading, releaseDate, synopsisHeading);

	const closeButton = document.createElement('button');
	closeButton.type = 'button';
	closeButton.textContent = 'Cerrar';
	closeButton.style.cssText = 'align-self:center;flex:0 0 auto;min-width:110px;padding:9px 20px;border:0;border-radius:6px;background:#005a96;color:#fff;font-size:1rem;cursor:pointer;';
	content.appendChild(closeButton);

	const onKeyDown = event => {
		if (event.key === 'Escape') close();
	};
	const close = () => {
		dialog.remove();
		document.removeEventListener('keydown', onKeyDown);
		if (backButton) {
			backButton.style.display = previousBackDisplay;
			if (previousBackAriaHidden === null) backButton.removeAttribute('aria-hidden');
			else backButton.setAttribute('aria-hidden', previousBackAriaHidden);
		}
		if (returnFocus && returnFocus.isConnected) returnFocus.focus();
	};
	closeButton.addEventListener('click', close);
	document.addEventListener('keydown', onKeyDown);
	dialog.appendChild(content);
	device.appendChild(dialog);
	dialog.focus();
}

document.addEventListener('DOMContentLoaded', function () {
    // Splash screen con fade in
    try {
        const body = document.body;
        const splash = document.createElement('div');
        splash.id = 'splash-screen';
        splash.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: #000;
            z-index: 9999;
            display: flex;
            justify-content: center;
            align-items: center;
            opacity: 0;
            transition: opacity 1s ease-in-out;
        `;
        splash.innerHTML = `<img src="images/cinex_screen.avif" alt="Cinex" style="width: 100%; height: 100%; object-fit: cover;">`;
        body.appendChild(splash);

        const showMainContent = () => {
            const mainContent = document.querySelector('.device');
            if (mainContent) {
                mainContent.style.transition = 'opacity 0.5s ease-in-out';
                mainContent.style.visibility = 'visible';
                mainContent.style.opacity = '1';
            }
        };
 
        // Forzar un reflow para asegurar que la transición se aplique
        void splash.offsetWidth;
 
        // 1. Iniciar el fade in
        splash.style.opacity = '1';
 
        // 2. Después de 2 segundos, iniciar el fade out del splash
        setTimeout(() => {
            splash.style.opacity = '0';
            // 3. Cuando el splash se desvanezca, mostrar el contenido principal y luego eliminar el splash
            splash.addEventListener('transitionend', () => {
                showMainContent();
                splash.remove();
            }, { once: true });
        }, 2000); // Duración total del splash screen visible
    } catch (err) {
        console.error('Error creating splash screen:', err);
        // Si hay un error con el splash, asegurarse de que el contenido principal se muestre
        showMainContent();
    }
    // Wrap header content in a div for better structure
	try {
		const header = document.querySelector('header');
		if (header) {
			const wrapper = document.createElement('div');
			wrapper.style.cssText = 'position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;padding: 30px 0px 0px 0px;';
			
			// Move all existing children from header to the new wrapper div
			while (header.firstChild) {
				wrapper.appendChild(header.firstChild);
			}
			
			// Append the new wrapper to the header
			header.appendChild(wrapper);
		}
	} catch (err) {
		console.error('Error wrapping header content:', err);
	}

	// Helper: if the activeElement is inside `el`, move focus to a safe target (readyBtn or body)
	function moveFocusIfInside(el, safeId) {
		try {
			if (!el) return;
			const active = document.activeElement;
			if (active && el.contains(active)) {
				const safe = (safeId && document.getElementById(safeId)) || document.getElementById('readyBtn') || document.body;
				// try to focus a safe element, otherwise blur the current
				if (safe && typeof safe.focus === 'function') {
					safe.focus();
				} else if (active && typeof active.blur === 'function') {
					active.blur();
				}
			}
		} catch (err) {
			// ignore focus errors
		}
	}

	// Helper to hide/show elements using inert when available, fallback to aria-hidden
	function setHidden(el, hidden) {
		if (!el) return;
		try {
			if ('inert' in HTMLElement.prototype) {
				el.inert = !!hidden;
				// keep aria-hidden for AT that don't understand inert
				if (hidden) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
			} else if ('inert' in el) {
				el.inert = !!hidden;
				if (hidden) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
			} else {
				// fallback to aria-hidden only
				el.setAttribute('aria-hidden', hidden ? 'true' : 'false');
			}
		} catch (err) {
			// older browsers: fallback
			el.setAttribute('aria-hidden', hidden ? 'true' : 'false');
		}
	}

	// Ensure form_5 header buttons exist and have working handlers.
	function ensureForm5HeaderHandlers() {
		try {
			const f5 = document.getElementById('form_5');
			const headerEl = document.querySelector('header');
			if (!headerEl) return;
			let f5b = document.getElementById('form5-backBtn');
			let f5c = document.getElementById('form5-contBtn');
			// create if missing
			if (!f5b) {
				f5b = document.createElement('button');
				f5b.id = 'form5-backBtn';
				f5b.type = 'button';
				f5b.textContent = 'Atras';
				headerEl.appendChild(f5b);
				f5b.style.display = 'block';
				try { setHidden(f5b, false); } catch (e) {}
			}
			if (!f5c) {
				f5c = document.createElement('button');
				f5c.id = 'form5-contBtn';
				f5c.type = 'button';
				f5c.textContent = 'Continuar';
				headerEl.appendChild(f5c);
				f5c.style.display = 'block';
				try { setHidden(f5c, false); } catch (e) {}
			}

			// attach handlers idempotently
			if (f5b && !f5b._bound) {
				f5b.addEventListener('click', function (e) {
					e && e.preventDefault && e.preventDefault();
					// close form_5
					try {
						const panel = document.getElementById('form_5');
						if (panel) {
							panel.classList.remove('in');
							setTimeout(() => { try { panel.parentNode && panel.parentNode.removeChild(panel); } catch (ex) {} }, 320);
						}
						// restore form_4 header buttons
						const hdrBack = document.getElementById('backBtn');
						const hdrCont = document.getElementById('continuarBtn');
						const seatsActive = !!document.getElementById('asientos-panel');
						if (hdrBack) { hdrBack.style.display = seatsActive ? 'none' : (hdrBack._prevDisplay || 'block'); try { setHidden(hdrBack, seatsActive); } catch (ex) {} }
						if (hdrCont) { hdrCont.style.display = seatsActive ? 'none' : (hdrCont._prevDisplay || 'block'); try { setHidden(hdrCont, seatsActive); } catch (ex) {} }
						['asientos-backBtn', 'asientos-contBtn'].forEach(id => {
							const button = document.getElementById(id);
							if (button) { button.style.display = seatsActive ? 'block' : 'none'; try { setHidden(button, !seatsActive); } catch (ex) {} }
						});
						// remove form5 header buttons
						try { const fb = document.getElementById('form5-backBtn'); if (fb && fb.parentNode) fb.parentNode.removeChild(fb); const fc = document.getElementById('form5-contBtn'); if (fc && fc.parentNode) fc.parentNode.removeChild(fc); } catch (ex) {}
						try {
							const title = document.querySelector('header h1 strong');
							if (title) title.textContent = seatsActive ? 'Asientos' : 'Boletos';
						} catch (ex) {}
					} catch (err) { /* ignore */ }
				});
				f5b._bound = true;
			}

			if (f5c && !f5c._bound) {
				f5c.addEventListener('click', function (e) {
					e && e.preventDefault && e.preventDefault();
					// open form_6 using the same logic the code uses in-place
					if (document.getElementById('form_6')) return;
					try {
						const parentF5 = document.getElementById('form_5');
						if (!parentF5) return;
						const form6 = document.createElement('div');
						form6.id = 'form_6';
						form6.className = 'clone-detail-panel';
						form6.style.zIndex = 110;
						const f6inner = document.createElement('div');
						f6inner.className = 'form6-content';
						// Reserve enough height for the purchase details and generated purchase number.
						f6inner.style.cssText = 'width:100%;height:100%;box-sizing:border-box;background:rgba(255,255,255,0.98);padding:0;margin:0;display:grid;grid-template-rows:28px 80px 28px 95px 28px 1fr;border-radius:0px 0px 0 0;';
						// row 1 (main info) - darker subtle bg (rounded top corners)
						const f6r1 = document.createElement('div');
						f6r1.innerHTML = '<strong>Datos de la compra</strong>';
						f6r1.style.cssText = 'display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
						// row 2 (separator-like) - blue background
						const f6r2 = document.createElement('div');
						f6r2.style.cssText = 'padding:12px;box-sizing:border-box;display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center;background:rgba(0,0,0,0.08);font-size:0.85rem;';
						const col1_r2 = document.createElement('div');
						col1_r2.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
						col1_r2.innerHTML = '<div><strong>Pelicula:</strong></div><div><strong>Formato:</strong></div><div><strong>Cine:</strong></div>';
						f6r2.appendChild(col1_r2);
						const col2_r2 = document.createElement('div');
						col2_r2.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
						col2_r2.innerHTML = '<div><strong>Sala:</strong></div><div><strong>Fecha:</strong></div><div><strong>Hora:</strong></div>';
						f6r2.appendChild(col2_r2);
						// row 3 (info)
						const f6r3 = document.createElement('div');
						f6r3.innerHTML = '<strong>Datos de la tarjeta</strong>';
						f6r3.style.cssText = 'display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
						// row 4 (same as row 2)
						const f6r4 = document.createElement('div');
						f6r4.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
						['Numero de Tarjeta:', 'CVV:', 'Vence:'].forEach(text => {
							const label = document.createElement('strong');
							label.textContent = text;
							const input = document.createElement('input');
							input.type = 'text';
							input.disabled = true; // Deshabilitar el input
							if (text === 'CVV:') input.style.width = '60px';
							else if (text === 'Vence:') input.style.width = '70px';
							else input.style.width = '100%';
							f6r4.appendChild(label);
							f6r4.appendChild(input);
						});
						// row 5 (flexible)
						const f6r5 = document.createElement('div');
						f6r5.innerHTML = '<strong>Datos personales</strong>';
						f6r5.style.cssText = 'display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
						// row 6 (same as row 2)
						const f6r6 = document.createElement('div');
						f6r6.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-content:start;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
						['Nombre:', 'Cedula:', 'e-mail:', 'tlf.:'].forEach(text => {
							const label = document.createElement('strong');
							label.textContent = text;
							const input = document.createElement('input');
							input.type = 'text';
							input.disabled = true; // Deshabilitar el input
							if (text === 'Cedula:') input.style.width = '80px';
							else if (text === 'e-mail:') input.style.width = '120px';
							else if (text === 'tlf.:') input.style.width = '100px';
							else input.style.width = '100%';
							f6r6.appendChild(label);
							f6r6.appendChild(input);
						});
						f6inner.appendChild(f6r1);
						f6inner.appendChild(f6r2);
						f6inner.appendChild(f6r3);
						f6inner.appendChild(f6r4);
						f6inner.appendChild(f6r5);
						f6inner.appendChild(f6r6);
						form6.appendChild(f6inner);
						parentF5.parentNode.insertBefore(form6, parentF5.nextSibling);
						// hide f5 header buttons while f6 active
						try { const f5bEl = document.getElementById('form5-backBtn'); const f5cEl = document.getElementById('form5-contBtn'); if (f5bEl) { f5bEl._prevDisplay = f5bEl.style.display; f5bEl.style.display='none'; try{ setHidden(f5bEl,true);}catch(e){} } if (f5cEl) { f5cEl._prevDisplay = f5cEl.style.display; f5cEl.style.display='none'; try{ setHidden(f5cEl,true);}catch(e){} } } catch(e){}
						// create form6 header buttons
						const headerEl2 = document.querySelector('header');
						let f6back = headerEl2 && document.getElementById('form6-backBtn');
						if (!f6back && headerEl2) { f6back = document.createElement('button'); f6back.id='form6-backBtn'; f6back.type='button'; f6back.textContent='Atras'; headerEl2.appendChild(f6back); f6back.style.display='block'; try{ setHidden(f6back,false);}catch(e){} }
						let f6cont = headerEl2 && document.getElementById('form6-contBtn');
						if (!f6cont && headerEl2) { f6cont = document.createElement('button'); f6cont.id='form6-contBtn'; f6cont.type='button'; f6cont.textContent='Continuar'; headerEl2.appendChild(f6cont); f6cont.style.display='block'; try{ setHidden(f6cont,false);}catch(e){} }
						void form6.offsetWidth; form6.classList.add('in');
						try { updateHeaderTitle(); } catch (e) { /* ignore */ }
						try { if (f6back && typeof f6back.focus === 'function') f6back.focus(); } catch (e) {}
						// wire f6 handlers via centralized helper
						try { ensureForm6Handlers(); } catch (e) {}
					} catch (err) { /* ignore */ }
				});
				f5c._bound = true;
			}
		} catch (err) { /* ignore */ }
	}

	// Observe DOM changes in the main device section and update header title accordingly.
	try {
		const deviceSection = document.querySelector('.device section') || document.body;
		const mo = new MutationObserver(function () {
			try { updateHeaderTitle(); } catch (e) { /* ignore */ }
		});
		mo.observe(deviceSection, { childList: true, subtree: true, attributes: true });
		// initial sync
		try { updateHeaderTitle(); } catch (e) { /* ignore */ }
	} catch (err) { /* ignore */ }

	// Ensure form_6 header buttons have handlers attached (idempotent)
	function ensureForm6Handlers() {
		try {
			console.debug('[ensureForm6Handlers] invoked');
			const f6c = document.getElementById('form6-contBtn');
			if (f6c && !f6c._bound) {
				f6c.addEventListener('click', function (e) {
					e && e.preventDefault && e.preventDefault();
					// "Listo" on form6 should close everything and go back to form_2
					try {
						// Find and remove all overlay forms
						['form_6', 'form_5', 'asientos-panel', 'form_4', 'form_3'].forEach(id => {
							const form = document.getElementById(id);
							if (form && form.parentNode) form.parentNode.removeChild(form);
						});
						['payment-loading-overlay', 'success-overlay'].forEach(id => {
							const overlay = document.getElementById(id);
							if (overlay) overlay.remove();
						});
						// Remove all temporary header buttons
						['form6-contBtn', 'form5-backBtn', 'form5-contBtn', 'asientos-backBtn', 'asientos-contBtn', 'continuarBtn'].forEach(id => {
							const btn = document.getElementById(id);
							if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
						});
						// Restore form_2 (the summary view)
						const form2 = document.getElementById('form_2');
						const backBtn = document.getElementById('backBtn');
						if (form2) {
							setHidden(form2, false);
							form2.style.display = '';
						}
						if (backBtn) {
							if (backBtn._form3Click) backBtn.removeEventListener('click', backBtn._form3Click);
							if (backBtn._form4Click) backBtn.removeEventListener('click', backBtn._form4Click);
							backBtn.removeEventListener('click', handleBackAction);
							backBtn.addEventListener('click', handleBackAction);
							delete backBtn._form3Click;
							delete backBtn._form4Click;
							backBtn.textContent = 'Atras';
							backBtn.dataset.role = 'back';
							backBtn.disabled = false;
							backBtn.style.display = 'inline-block';
							setHidden(backBtn, false);
						}
						// Restaurar el título del header a "Cartelera"
						try {
							const headerH1 = document.querySelector('header h1');
							if (headerH1) {
								const strong = headerH1.querySelector('strong');
								if (strong) strong.textContent = 'Cartelera';
								else headerH1.textContent = 'Cartelera';
							}
						} catch (err) { /* ignore */ }
								try { updateHeaderTitle(); } catch (e) { /* ignore */ }

					} catch (err) { /* ignore */ }
				});
				f6c._bound = true;
			}
		} catch (err) { /* ignore */ }
	}

	function hideEstrenosView() {
		const estrenosDiv = document.getElementById('estrenos');
		if (estrenosDiv && estrenosDiv.parentNode) {
			estrenosDiv.parentNode.removeChild(estrenosDiv);
		}
	}

	function hideCinesView() {
		const cinesDiv = document.getElementById('cines-view');
		if (cinesDiv && cinesDiv.parentNode) {
			cinesDiv.parentNode.removeChild(cinesDiv);
		}
		const cinesBackButton = document.getElementById('cines-backBtn');
		if (cinesBackButton) cinesBackButton.remove();
	}

	function hideAccountView() {
		const accountDiv = document.getElementById('account');
		if (accountDiv && accountDiv.parentNode) {
			accountDiv.parentNode.removeChild(accountDiv);
		}
	}

	function hideFormatoView() {
		const formatoDiv = document.getElementById('formato');
		if (formatoDiv && formatoDiv.parentNode) {
			formatoDiv.parentNode.removeChild(formatoDiv);
		}
	}

	function hideAllHeaderButtons() {
		const buttonIds = [
			'readyBtn', 'backBtn', 'continuarBtn',
			'form5-backBtn', 'form5-contBtn',
			'form6-backBtn', 'form6-contBtn',
			'form7-backBtn', 'form7-contBtn'
		];
		buttonIds.forEach(id => {
			const btn = document.getElementById(id);
			if (btn) {
				btn.style.display = 'none';
			}
		});
	}

	function hideReadyButton() {
		const readyButton = document.getElementById('readyBtn');
		if (readyButton) {
			readyButton.style.display = 'none';
			setHidden(readyButton, true);
		}
	}

	// Central helper: actualizar el título del header según el formulario/overlay activo.
	// Reglas:
	// - Si `form_6` está presente y con clase `in` -> mostrar "Recibo".
	// - Si no, detectar el primer formulario/overlay visible de mayor prioridad
	//   (form_5 -> Pago, form_4 -> Boletos, form_3 -> Pelicula, form_2 -> Cartelera,
	//    account -> Ingresar, formato -> Formato, cines-view -> Cines, estrenos -> Estrenos)
	// - Si ninguno aplica, dejar el título por defecto ('Ciudad').
	function updateHeaderTitle() {
		function isVisible(el) {
			if (!el) return false;
			try {
				if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return false;
				if ('inert' in el && el.inert) return false;
				const rects = el.getClientRects && el.getClientRects();
				return !!(rects && rects.length);
			} catch (err) {
				return true; // be permissive on errors
			}
		}
		try {
			const headerH1 = document.querySelector('header h1');
			if (!headerH1) return;
			const setTitle = (t) => {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = t; else headerH1.textContent = t;
			};

			const registrationView = document.getElementById('account-register-view');
			if (registrationView && !registrationView.hidden && isVisible(registrationView)) {
				setTitle('Registro');
				return;
			}

			const accountEl = document.getElementById('account');
			const account2El = document.getElementById('account_2');
			if (account2El && isVisible(account2El)) { setTitle('Cuenta'); return; }
			if (accountEl && isVisible(accountEl)) { setTitle('Cuenta'); return; }
			const formatMovieView = document.getElementById('cinex-format-movies-view');
			if (formatMovieView && isVisible(formatMovieView)) {
				setTitle(formatMovieView.dataset.headerTitle || 'Películas 3D');
				return;
			}
			const formatoEl = document.getElementById('formato');
			if (formatoEl && isVisible(formatoEl)) { setTitle('Formato'); return; }
			const cinesEl = document.getElementById('cines-view');
			if (cinesEl && isVisible(cinesEl)) { setTitle('Cines'); return; }
			const estrenosEl = document.getElementById('estrenos');
			if (estrenosEl && isVisible(estrenosEl)) { setTitle('Estrenos'); return; }

			const f6 = document.getElementById('form_6');
			if (f6 && f6.classList.contains('in')) { setTitle('Recibo'); return; }

			const f5 = document.getElementById('form_5');
			if (f5 && f5.classList.contains('in')) { setTitle('Pago'); return; }

			const seatsPanel = document.getElementById('asientos-panel');
			if (seatsPanel && seatsPanel.classList.contains('in')) { setTitle('Asientos'); return; }

			const f4 = document.getElementById('form_4');
			if (f4 && f4.classList.contains('in')) { setTitle('Boletos'); return; }

			const f3 = document.getElementById('form_3');
			if (f3 && f3.classList.contains('in')) { setTitle('Pelicula'); return; }

			const f2 = document.getElementById('form_2');
			if (f2 && isVisible(f2)) { setTitle('Cartelera'); return; }

			// fallback
			setTitle('Ciudad');
		} catch (err) { /* ignore */ }
	}

	function showEstrenosView() {
		// Si la vista ya existe, no hacer nada.
		if (document.getElementById('estrenos')) return;
	
		// Ocultar otras vistas si están abiertas
		hideAccountView();
		hideCinesView();
		hideFormatoView();
		const form2 = document.getElementById('form_2');
		if (form2) setHidden(form2, true);

		// Ocultar todos los botones del header
		hideAllHeaderButtons();

		// Set header title
		try {
			const headerH1 = document.querySelector('header h1');
			if (headerH1) {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = 'Estrenos'; else headerH1.textContent = 'Estrenos';
			}
		} catch (e) { /* ignore */ }
	
		const estrenosDiv = document.createElement('div');
		estrenosDiv.id = 'estrenos';
		estrenosDiv.style.cssText = `
			position: absolute;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			background-color: white;
			z-index: 150;
			padding: 0.5rem;
			box-sizing: border-box;
			overflow-y: auto;
		`;
	
		const gridContainer = document.createElement('div');
		gridContainer.style.cssText = `
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			gap: 0.5rem;
			width: 100%;
		`;
	
		const estrenosNames = [
			'The Revenant',
			'Brooklyn',
			'Cinderella',
			'Creed',
			'Crimson Peak',
			'Ex_Machina',
			'Sicario',
			'Spectre',
			'Spotlight',
			'Straight Outta Compton',
			'The Big Short',
			'The Hateful Eight'
		];

		const estrenosImages = [
			'images/estrenos/the_revenant.avif',
			'images/estrenos/brooklyn.avif',
			'images/estrenos/cinderella.avif',
			'images/estrenos/creed.avif',
			'images/estrenos/crimson_peak.avif',
			'images/estrenos/ex_machina.avif',
			'images/estrenos/sicario.avif',
			'images/estrenos/spectre.avif',
			'images/estrenos/spotlight.avif',
			'images/estrenos/straight_outta_compton.avif',
			'images/estrenos/the_big_short.avif',
			'images/estrenos/the_hateful_eight.avif'
		];

		for (let i = 0; i < 12; i++) { // 4 filas * 3 columnas = 12 items
			const cell = document.createElement('div');
			cell.style.cssText = `
				display: flex;
				flex-direction: column;
				justify-content: flex-start;
				align-items: center;
				gap: 0.5rem;
				text-align: center;
				font-size: 0.8rem;
				cursor: pointer;
				margin-bottom: 10px;
			`;
			// Add margin-top to the first row
			if (i < 3) {
				cell.style.marginTop = '10px';
			}

			const img = document.createElement('img');
			img.src = estrenosImages[i] || 'images/example.svg'; // Use premiere image or placeholder
			img.alt = `Portada de ${estrenosNames[i]}`;
			img.tabIndex = 0;
			img.setAttribute('role', 'button');
			img.setAttribute('aria-label', `Ver sinopsis de ${estrenosNames[i]}`);
			img.style.cssText = `
				width: 100%;
				height: 110px;
				object-fit: cover;
				border-radius: 3px;
			`;
			img.addEventListener('click', event => {
				event.stopPropagation();
				openMovieSynopsis(estrenosNames[i], img.src, img);
			});
			img.addEventListener('keydown', event => {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					event.stopPropagation();
					openMovieSynopsis(estrenosNames[i], img.src, img);
				}
			});
			const text = document.createElement('div');
			text.textContent = estrenosNames[i] || 'Lorem Ipsum';

			cell.appendChild(img);
			cell.appendChild(text);

			cell.addEventListener('click', () => {
				goToForm2();
			});

			gridContainer.appendChild(cell);
		}
	
		estrenosDiv.appendChild(gridContainer);
		document.querySelector('.device section').appendChild(estrenosDiv);
	}

	function showCinesView() {
		// Si la vista ya existe, no hacer nada.
		if (document.getElementById('cines-view')) return;

		// Ocultar otras vistas si están abiertas
		hideAccountView();
		hideEstrenosView();
		hideFormatoView();
		const form2 = document.getElementById('form_2');
		if (form2) setHidden(form2, true);
		// Ocultar también el formulario principal si está visible
		const mainForm = document.querySelector('form');
		if (mainForm) setHidden(mainForm, true);

		// Ocultar todos los botones del header
		hideAllHeaderButtons();

		// Set header title
		try {
			const headerH1 = document.querySelector('header h1');
			if (headerH1) {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = 'Cines'; else headerH1.textContent = 'Cines';
			}
		} catch (e) { /* ignore */ }

		const cinesDiv = document.createElement('div');
		cinesDiv.id = 'cines-view';
		cinesDiv.style.cssText = `
			position: absolute;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			background-color: white;
			z-index: 150;
			padding: 0.5rem;
			box-sizing: border-box;
			overflow-y: auto;
		`;

		const movieCatalog = [
			['30diasdenoche.avif', '30 días de noche'],
			['accidente.avif', 'Accidente'],
			['anaconda.avif', 'Anaconda'],
			['apaches.avif', 'Apaches'],
			['arde.avif', 'Arde'],
			['aviones2.avif', 'Aviones 2'],
			['blancanieves.avif', 'Blancanieves'],
			['brooklyn.avif', 'Brooklyn'],
			['catedraldelmar.avif', 'La catedral del mar'],
			['cinderella.avif', 'Cinderella'],
			['cities.avif', 'Cities'],
			['colegas.avif', 'Colegas'],
			['costadelsol.avif', 'Costa del Sol'],
			['creed.avif', 'Creed'],
			['crimson_peak.avif', 'Crimson Peak'],
			['elcontinental.avif', 'El Continental'],
			['elgransantoro.avif', 'El gran Santoro'],
			['elincidente.avif', 'El incidente'],
			['elnudo.avif', 'El nudo'],
			['elpacto.avif', 'El pacto'],
			['entertainment.avif', 'Entertainment'],
			['espias.avif', 'Espías'],
			['estoyvivo.avif', 'Estoy vivo'],
			['fariña.avif', 'Fariña'],
			['fastandfurious.avif', 'Fast & Furious'],
			['felix.avif', 'Félix'],
			['gantz.avif', 'Gantz'],
			['grace.avif', 'Grace'],
			['haciendocerveza.avif', 'Haciendo cerveza'],
			['hierro.avif', 'Hierro'],
			['highseas.avif', 'Alta mar'],
			['icarus.avif', 'Ícarus'],
			['inseguridad.avif', 'Inseguridad'],
			['juegossucios.avif', 'Juegos sucios'],
			['juegosucio.avif', 'Juego sucio'],
			['juegosucioenlasvegas.avif', 'Juego sucio en Las Vegas'],
			['laberinto.avif', 'Laberinto'],
			['lacaraoculta.avif', 'La cara oculta'],
			['ladulzuradelavida.avif', 'La dulzura de la vida'],
			['lallamada.avif', 'La llamada'],
			['laschicasdelcable.avif', 'Las chicas del cable'],
			['lasonatadelsilencio.avif', 'La sonata del silencio'],
			['losnuestros.avif', 'Los nuestros'],
			['lossecretosdemiren.avif', 'Los secretos de Miren'],
			['magnumopus.avif', 'Magnum Opus'],
			['mardeplastico.avif', 'Mar de plástico'],
			['matadero.avif', 'Matadero'],
			['meninblack.avif', 'Men in Black'],
			['merli.avif', 'Merlí'],
			['noentraralazona.avif', 'No entrar a la zona'],
			['operationuncle.avif', 'Operación U.N.C.L.E.'],
			['perdonameseñor.avif', 'Perdóname, Señor'],
			['peste.avif', 'La peste'],
			['predators.avif', 'Predators'],
			['presuntosculpables.avif', 'Presuntos culpables'],
			['pulsasiones.avif', 'Pulsaciones'],
			['pulserasrojas.avif', 'Pulseras rojas'],
			['rabia.avif', 'Rabia'],
			['seishermanas.avif', 'Seis hermanas'],
			['sequieneres.avif', 'Sé quién eres'],
			['sicario.avif', 'Sicario'],
			['silencioenlanieve.avif', 'Silencio en la nieve'],
			['sinsajo.avif', 'Sinsajo'],
			['spectre.avif', 'Spectre'],
			['spotlight.avif', 'Spotlight'],
			['straight_outta_compton.avif', 'Straight Outta Compton'],
			['the_revenan.avif', 'The Revenant'],
			['todoporeljuego.avif', 'Todo por el juego'],
			['tomorrowland.avif', 'Tomorrowland'],
			['toyboy.avif', 'Toy Boy'],
			['traicion.avif', 'Traición'],
			['vampiros.avif', 'Vampiros'],
			['verguenza.avif', 'Vergüenza'],
			['visavis.avif', 'Vis a vis'],
			['vueloil8714.avif', 'Vuelo IL 8714']
		].map(([file, title]) => ({ src: `images/peliculas/${file}`, title }));

		const gridContainer = document.createElement('div');
		gridContainer.style.cssText = `
			display: grid;
			grid-template-columns: repeat(2, 1fr);
			gap: 0.5rem;
			width: 100%;
		`;

		const statePhotos = {
			'anzoategui': 'images/estados/anzoategui.avif',
			'barinas': 'images/estados/barinas.avif',
			'distrito-capital': 'images/estados/distrito-capital.avif',
			'falcon': 'images/estados/falcon.avif',
			'la-guaira': 'images/estados/la-guaira.avif',
			'lara': 'images/estados/lara.avif',
			'merida': 'images/estados/merida.avif',
			'miranda': 'images/estados/miranda.avif',
			'nueva-esparta': 'images/estados/nueva-esparta.avif',
			'sucre': 'images/estados/sucre.avif',
			'trujillo': 'images/estados/trujillo.avif',
			'zulia': 'images/estados/zulia.avif'
		};

		const cinemaAddresses = {
			'anzoategui': [
				'Avenida Daniel Camejo Octavio, Complejo Turístico El Morro, Lechería, Municipio Diego Bautista Urbaneja'
			],
			'barinas': [
				'Avenida Los Andes con Calle Suiza (o Calle Andrés Bello), Sector Alto Barinas, Municipio Barinas'
			],
			'distrito-capital': [
				'Avenida Casanova, Sabana Grande, Parroquia El Recreo, Municipio Libertador',
				'Avenida Paseo Los Ilustres, Urbanización El Valle, Parroquia El Valle, Municipio Libertador',
				'Avenida José Antonio Páez, entre Avenida Santander y Avenida D, El Paraíso, Municipio Libertador'
			],
			'falcon': [
				'Avenida 6, Urbanización Las Virtudes, Sector Comunidad Cardón, Parroquia Punta Cardón, Municipio Carirubana',
				'Avenida Intercomunal Alí Primera, Sector Hato Nuevo, Municipio Carirubana'
			],
			'la-guaira': [
				'Avenida La Armada, Parroquia Urimare, Municipio Vargas'
			],
			'lara': [
				'Avenida Florencio Jiménez con Avenida La Salle, Urbanización El Sisal, Municipio Iribarren'
			],
			'merida': [
				'Avenida Los Próceres, Sector La Otra Banda, Parroquia Antonio Spinetti Dini, Municipio Libertador'
			],
			'miranda': [
				'Avenida El Paují, Urbanización Los Naranjos, Municipio El Hatillo',
				'Avenida Sur, Urbanización La Lagunita Country Club, Municipio El Hatillo',
				'Avenida Libertador con Calle Los Ángeles, Municipio Chacao',
				'Avenida Blandín con Santa Teresa de Jesús, La Castellana, Municipio Chacao',
				'Avenida Principal de Las Mercedes, Calle Nicolás Copérnico, Urbanización Las Mercedes, Municipio Baruta',
				'Avenida Rómulo Betancourt (Subida de Los Naranjos), Sector El Cafetal, Municipio Baruta',
				'Avenida Intercomunal Guarenas-Guatire, Sector Buenaventura Country Club, Municipio Zamora'
			],
			'nueva-esparta': [
				'Avenida Jóvito Villalba, Sector Los Robles, Municipio Maneiro'
			],
			'sucre': [
				'Avenida Perimetral, Sector El Dique, Municipio Sucre'
			],
			'trujillo': [
				'Avenida Bolívar, Sector Las Acacias, Municipio Valera (dirección referencial: Avenida 5 con Calle 6, Sector La Plata)'
			],
			'zulia': [
				'Avenida Intercomunal, Sector Las Morochas, Municipio Cabimas',
				'Avenida 28 La Limpia, Urbanización Francisco de Miranda, Parroquia Raúl Leoni, Municipio Maracaibo',
				'Avenida El Milagro, Municipio Maracaibo',
				'Avenida 5, vía principal de San Francisco, Sector El Perú, Municipio San Francisco'
			]
		};

		const cinemaImages = {
			'anzoategui': ['images/cines/cc_plaza_mayor.avif'],
			'barinas': ['images/cines/cima_plaza.avif'],
			'distrito-capital': [
				'images/cines/cc_elrecreo.avif',
				'images/cines/cc_losproceres.avif',
				'images/cines/cc_multiplazaparaiso.avif'
			],
			'falcon': [
				'images/cines/cc_las_virtudes.avif',
				'images/cines/cc_sambil_paraguana.avif'
			],
			'la-guaira': ['images/cines/cc_planeta_sotavento.avif'],
			'lara': ['images/cines/cc_metropolis.avif'],
			'merida': ['images/cines/cc_alto_prado.avif'],
			'miranda': [
				'images/cines/cc_galeriaslosnaranjos.avif',
				'images/cines/cc_paseoelhatillo.avif',
				'images/cines/cc_sambil_chacao.avif',
				'images/cines/cc_sanignacio_chacao.avif',
				'images/cines/cc_tolon.avif',
				'images/cines/parque_cerroverde.avif',
				'images/cines/cc_buenaventura.avif'
			],
			'nueva-esparta': ['images/cines/parque_costa_azul.avif'],
			'sucre': ['images/cines/cc_marina_plaza.avif'],
			'trujillo': ['images/cines/cc_valera_plaza.avif'],
			'zulia': [
				'images/cines/cc_costa_mall.avif',
				'images/cines/cc_galerias_mall.avif',
				'images/cines/cc_lagomall.avif',
				'images/cines/cc_mallpaseosanfrancisco.avif'
			]
		};

		const cityEntries = Array.from(document.querySelectorAll('.city-labels label')).map(label => {
			const stateId = label.getAttribute('for');
			const cityName = label.querySelector('span')?.textContent.trim();
			const cinemas = stateData[stateId];
			const addresses = cinemaAddresses[stateId];
			const stateCinemaImages = cinemaImages[stateId];
			if (!cityName || !Array.isArray(cinemas)) {
				console.error('No se pudo cargar el listado de cines para un estado:', stateId);
				return null;
			}
			if (!Array.isArray(addresses) || addresses.length !== cinemas.length) {
				console.error('La cantidad de direcciones no coincide con los cines del estado:', stateId);
				return null;
			}
			if (!Array.isArray(stateCinemaImages) || stateCinemaImages.length !== cinemas.length) {
				console.error('La cantidad de imágenes no coincide con los cines del estado:', stateId);
				return null;
			}
			const statePhotoSrc = statePhotos[stateId];
			if (!statePhotoSrc) {
				console.error('No se encontró una fotografía de Unsplash para el estado:', stateId);
				return null;
			}

			if (cinemas.length === 0) {
				console.error(`El estado ${cityName} no tiene cines configurados en la pantalla Ciudades.`);
			}

			return { stateId, cityName, cinemas: [...cinemas], addresses, cinemaImages: stateCinemaImages, statePhotoSrc };
		}).filter(Boolean);
		let cinemaPosterSet = 0;
		cityEntries.forEach(entry => {
			entry.billboards = entry.cinemas.map(() => {
				const movies = Array.from({ length: 9 }, (_, index) =>
					movieCatalog[(cinemaPosterSet * 9 + index) % movieCatalog.length]
				);
				cinemaPosterSet++;
				return movies;
			});
		});

		function showStateCinemas({ cityName, cinemas, addresses, cinemaImages, billboards }) {
			if (document.getElementById('state-cines-list')) return;
			gridContainer.style.display = 'none';

			const cinemaList = document.createElement('div');
			cinemaList.id = 'state-cines-list';
			cinemaList.style.cssText = `
				display: flex;
				flex-direction: column;
				gap: 1rem;
				width: 100%;
				padding-top: 0.5rem;
			`;
			let cinemaDetail = null;
			let showingCinemaDetail = false;
			let openOnlyCinemaDetail = null;

			cinemas.forEach((cinemaName, cinemaIndex) => {
				const cinema = document.createElement('div');
				cinema.style.cssText = `
					display: flex;
					flex-direction: column;
					align-items: center;
					gap: 0.5rem;
					width: 100%;
					text-align: center;
					font-size: 0.8rem;
					cursor: pointer;
				`;
				cinema.tabIndex = 0;
				cinema.setAttribute('role', 'button');
				cinema.setAttribute('aria-label', `Ver cartelera de ${cinemaName}`);

				const img = document.createElement('img');
				img.src = cinemaImages[cinemaIndex];
				img.alt = cinemaName;
				img.style.cssText = `
					display: block;
					width: 100%;
					height: auto;
					aspect-ratio: 16 / 9;
					object-fit: cover;
					border-radius: 3px;
				`;

				const name = document.createElement('div');
				name.textContent = cinemaName;

				cinema.appendChild(img);
				cinema.appendChild(name);
				cinemaList.appendChild(cinema);

				const openCinemaDetail = () => {
					if (cinemaDetail) cinemaDetail.remove();
					const [location, ...cinemaNameParts] = cinemaName.split(':');
					const locationName = cinemaNameParts.length > 0 ? location.trim() : cityName;
					const displayedCinemaName = cinemaNameParts.length > 0
						? cinemaNameParts.join(':').trim()
						: cinemaName;

					cinemaDetail = document.createElement('div');
					cinemaDetail.id = 'cinema-detail-view';
					cinemaDetail.style.cssText = `
						width: 100%;
						padding-top: 0.5rem;
						box-sizing: border-box;
					`;

					const detailHeader = document.createElement('div');
					detailHeader.style.cssText = `
						display: flex;
						flex-direction: column;
						align-items: center;
						gap: 0.5rem;
						margin-bottom: 1rem;
						text-align: center;
						font-size: 0.9rem;
					`;

					const detailImage = document.createElement('img');
					detailImage.src = cinemaImages[cinemaIndex];
					detailImage.alt = cinemaName;
					detailImage.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:3px;';

					const detailName = document.createElement('div');
					const locationNameLabel = document.createElement('strong');
					locationNameLabel.textContent = `${locationName}:`;
					locationNameLabel.style.fontWeight = 'bold';
					detailName.append(locationNameLabel, ` ${displayedCinemaName}`);

					const locationText = document.createElement('div');
					const locationLabel = document.createElement('strong');
					locationLabel.textContent = 'Ubicación:';
					locationLabel.style.fontWeight = 'bold';
					locationText.append(locationLabel, ` ${addresses[cinemaIndex]}`);

					detailHeader.append(detailImage, detailName, locationText);
					cinemaDetail.appendChild(detailHeader);

					const billboardTitle = document.createElement('h2');
					billboardTitle.textContent = 'Cartelera';
					billboardTitle.style.cssText = 'margin:0 0 0.75rem;font-size:1rem;text-align:center;';
					cinemaDetail.appendChild(billboardTitle);

					const billboard = document.createElement('div');
					billboard.style.cssText = `
						display: grid;
						grid-template-columns: repeat(3, 1fr);
						gap: 0.5rem;
						width: 100%;
					`;
					const billboardMovies = billboards[cinemaIndex];

					for (let index = 0; index < 9; index++) {
						const movie = document.createElement('div');
						movie.style.cssText = `
							display: flex;
							flex-direction: column;
							align-items: center;
							gap: 0.35rem;
							margin-bottom: 0.5rem;
							text-align: center;
							font-size: 0.75rem;
						`;

						const movieImage = document.createElement('img');
						const movieData = billboardMovies[index];
						movieImage.src = movieData.src;
						movieImage.alt = `Póster de ${movieData.title}`;
						movieImage.style.cssText = 'display:block;width:100%;aspect-ratio:2/3;height:auto;object-fit:cover;border-radius:3px;';

						const movieName = document.createElement('div');
						movieName.textContent = movieData.title;

						movie.append(movieImage, movieName);
						billboard.appendChild(movie);
					}

					cinemaDetail.appendChild(billboard);
					cinemaList.style.display = 'none';
					cinemaDetail.style.display = 'block';
					cinemaList.parentNode.appendChild(cinemaDetail);
					showingCinemaDetail = true;
					backButton.setAttribute('aria-label', `Volver a los cines de ${cityName}`);
					cinesDiv.scrollTop = 0;
				};

				cinema.addEventListener('click', openCinemaDetail);
				cinema.addEventListener('keydown', event => {
					if (event.key === 'Enter' || event.key === ' ') {
						event.preventDefault();
						openCinemaDetail();
					}
				});
				if (cinemas.length === 1) openOnlyCinemaDetail = openCinemaDetail;
			});

			const backButton = document.createElement('button');
			backButton.id = 'cines-backBtn';
			backButton.type = 'button';
			backButton.textContent = 'Atrás';
			backButton.setAttribute('aria-label', `Volver a la lista de estados desde ${cityName}`);
			backButton.style.cssText = `
				position: absolute;
				left: 0.75rem;
				top: 50%;
				transform: translateY(-50%);
				margin-top: 10px;
				background: transparent;
				border: 1px solid rgba(255,255,255,0.9);
				color: rgba(255,255,255,0.9);
				padding: 0.35rem 0.7rem;
				border-radius: 0.35rem;
				font-size: 0.85rem;
				cursor: pointer;
				z-index: 151;
			`;
			backButton.addEventListener('click', () => {
				if (showingCinemaDetail) {
					cinemaDetail.remove();
					cinemaDetail = null;
					showingCinemaDetail = false;
					if (cinemas.length === 1) {
						cinemaList.remove();
						backButton.remove();
						gridContainer.style.display = 'grid';
					} else {
						cinemaList.style.display = 'flex';
						backButton.setAttribute('aria-label', `Volver a la lista de estados desde ${cityName}`);
					}
					cinesDiv.scrollTop = 0;
					return;
				}
				cinemaList.remove();
				backButton.remove();
				gridContainer.style.display = 'grid';
			});

			document.querySelector('.device header').appendChild(backButton);
			cinesDiv.appendChild(cinemaList);
			if (openOnlyCinemaDetail) openOnlyCinemaDetail();
		}

		cityEntries.forEach((cityEntry, index) => {
			const { cityName, statePhotoSrc } = cityEntry;
			const cell = document.createElement('div');
			cell.style.cssText = `
				display: flex;
				flex-direction: column;
				justify-content: center;
				align-items: center;
				gap: 0.5rem;
				text-align: center;
				font-size: 0.8rem;
				margin-bottom: 10px;
			`;
			cell.style.cursor = 'pointer';
			cell.tabIndex = 0;
			cell.setAttribute('role', 'button');
			cell.setAttribute('aria-label', `Ver cines de ${cityName}`);
			// Add margin-top to the first row
			if (index < 2) {
				cell.style.marginTop = '10px';
			}

			const img = document.createElement('img');
			img.src = statePhotoSrc;
			img.alt = `Imagen ilustrativa de ${cityName}`;
			img.style.cssText = `
				width: 100%;
				height: auto;
				object-fit: cover;
				border-radius: 3px;
			`;
			const text = document.createElement('div');
			text.textContent = cityName;
			text.style.fontWeight = 'bold';

			cell.appendChild(img);
			cell.appendChild(text);

			cell.addEventListener('click', () => showStateCinemas(cityEntry));
			cell.addEventListener('keydown', event => {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					showStateCinemas(cityEntry);
				}
			});

			gridContainer.appendChild(cell);
		});

		cinesDiv.appendChild(gridContainer);
		document.querySelector('.device section').appendChild(cinesDiv);
	}

	function showAccountView() {
		const existingAccount = document.getElementById('account');
		if (existingAccount) {
			const registrationView = existingAccount.querySelector('#account-register-view');
			if (registrationView && !registrationView.hidden) {
				registrationView.hidden = true;
				const loginView = existingAccount.querySelector('.grid');
				if (loginView) loginView.hidden = false;
				const status = registrationView.querySelector('.register-status');
				if (status) status.textContent = '';
				const accountBackButton = document.getElementById('backBtn');
				if (accountBackButton) {
					accountBackButton.style.display = 'none';
					setHidden(accountBackButton, true);
				}
				const heading = document.querySelector('header h1 strong');
				if (heading) heading.textContent = 'Cuenta';
			}
			return;
		}
	
		// Ocultar otras vistas si están abiertas
		hideCinesView();
		hideEstrenosView();
		hideFormatoView();
		const form2 = document.getElementById('form_2');
		if (form2) setHidden(form2, true);
	
		// Ocultar todos los botones del header
		hideAllHeaderButtons();
		hideReadyButton();

		// Set header title
		try {
			const headerH1 = document.querySelector('header h1');
			if (headerH1) {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = 'Cuenta'; else headerH1.textContent = 'Cuenta';
			}
		} catch (e) { /* ignore */ }
	
		const accountDiv = document.createElement('div');
		accountDiv.id = 'account';
		// Apply styles from login project
		accountDiv.style.cssText = `
			position: absolute;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			background-color: #2c3338;
			z-index: 150;
			box-sizing: border-box;
			display: flex;
			align-items: center;
			justify-content: center;
			font-family: "Open Sans", sans-serif;
			color: #606468;
			overflow-y: hidden; /* Evitar la barra de desplazamiento vertical */
		`;
	
		// Replicate the structure from login/index.html
		accountDiv.innerHTML = `
			<style>
				#account .icon { height: 1em; display: inline-block; fill: #606468; width: 1em; vertical-align: middle; }
				#account .hidden { border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; width: 1px; }
				#account input { background-image: none; border: 0; color: inherit; font: inherit; margin: 0; outline: 0; padding: 0; transition: background-color 0.3s; }
				#account input[type="submit"] { cursor: pointer; }
				#account .form { display: grid; gap: 0.875rem; }
				#account .form input[type="password"], #account .form input[type="text"], #account .form input[type="submit"] { width: 100%; }
				#account .form__field { display: flex; }
				#account .form__input { flex: 1; }
				#account .login { color: #eee; }
				#account .login label, #account .login input[type="text"], #account .login input[type="password"], #account .login input[type="submit"] { border-radius: 0.25rem; padding: 1rem; }
				#account .login label { background-color: #363b41; border-bottom-right-radius: 0; border-top-right-radius: 0; padding-left: 1.25rem; padding-right: 1.25rem; }
				#account .login input[type="password"], #account .login input[type="text"] { background-color: #3b4148; border-bottom-left-radius: 0; border-top-left-radius: 0; }
				#account .login input[type="password"]:focus, #account .login input[type="password"]:hover, #account .login input[type="text"]:focus, #account .login input[type="text"]:hover { background-color: #434a52; }
				#account .login input[type="submit"] { background-color: #005a96; color: #eee; font-weight: 700; text-transform: uppercase; }
				#account .login input[type="submit"]:focus { background-color: #d44179; }
				#account .login input[type="submit"]:hover { background-color: #27ABE1; }
				#account p { margin-top: 1.5rem; margin-bottom: 1.5rem; }
				#account .text--center { text-align: center; }
				#account a { color: #eee; outline: 0; text-decoration: none; }
				#account a:focus, #account a:hover { text-decoration: underline; }
			</style>
			<div class="grid" style="width: 90%; margin-left: auto; margin-right: auto; max-width: 20rem;">
				<form action="#" method="POST" class="form login">
					<div class="form__field">
						<label for="login__username">
							<svg class="icon" viewBox="0 0 1792 1792"><path d="M1600 1405q0 120-73 189.5t-194 69.5H459q-121 0-194-69.5T192 1405q0-53 3.5-103.5t14-109T236 1084t43-97.5 62-81 85.5-53.5T538 832q9 0 42 21.5t74.5 48 108 48T896 971t133.5-21.5 108-48 74.5-48 42-21.5q61 0 111.5 20t85.5 53.5 62 81 43 97.5 26.5 108.5 14 109 3.5 103.5zm-320-893q0 159-112.5 271.5T896 896 624.5 783.5 512 512t112.5-271.5T896 128t271.5 112.5T1280 512z"/></svg>
							<span class="hidden">Usuario</span>
						</label>
						<input autocomplete="username" id="login__username" type="text" name="username" class="form__input" placeholder="Usuario" required>
					</div>
					<div class="form__field">
						<label for="login__password">
							<svg class="icon" viewBox="0 0 1792 1792"><path d="M640 768h512V576q0-106-75-181t-181-75-181 75-75 181v192zm832 96v576q0 40-28 68t-68 28H416q-40 0-68-28t-28-68V864q0-40 28-68t68-28h32V576q0-184 132-316t316-132 316 132 132 316v192h32q40 0 68 28t28 68z"/></svg>
							<span class="hidden">Contraseña</span>
						</label>
						<input id="login__password" type="password" name="password" class="form__input" placeholder="Contraseña" required>
					</div>
					<div class="form__field">
						<input type="submit" value="Ingresar">
					</div>
				</form>
				<p class="text--center">¿No eres miembro? <a href="#">Regístrate</a> <svg class="icon" viewBox="0 0 1792 1792"><path d="M1600 960q0 54-37 91l-651 651q-39 37-91 37-51 0-90-37l-75-75q-38-38-38-91t38-91l293-293H245q-52 0-84.5-37.5T128 1024V896q0-53 32.5-90.5T245 768h704L656 474q-38-36-38-90t38-90l75-75q38-38 90-38 53 0 91 38l651 651q37 35 37 90z"/></svg></p>
			</div>
		`;
	
		document.querySelector('.device section').appendChild(accountDiv);

		const loginView = accountDiv.querySelector('.grid');
		const registerView = document.createElement('div');
		registerView.id = 'account-register-view';
		registerView.hidden = true;
		registerView.style.cssText = 'position:absolute;inset:0;z-index:1;box-sizing:border-box;width:100%;height:100%;overflow-y:auto;padding:24px 16px;background:#2c3338;color:#eee;font-family:"Open Sans",sans-serif;';
		registerView.innerHTML = `
			<div style="width:100%;max-width:24rem;margin:0 auto;">
				<form class="form register-form" novalidate>
					<label class="register-field">Nombre completo
						<input name="name" type="text" autocomplete="name" placeholder="Nombre y apellido" required maxlength="100">
					</label>
					<label class="register-field">Usuario
						<input name="username" type="text" autocomplete="username" placeholder="Elige un usuario" required minlength="3" maxlength="30">
					</label>
					<label class="register-field">Correo electrónico
						<input name="email" type="email" autocomplete="email" placeholder="nombre@correo.com" required>
					</label>
					<label class="register-field">Teléfono
						<input name="phone" type="tel" autocomplete="tel" placeholder="0414 1234567" required>
					</label>
					<label class="register-field">Cédula de Identidad
						<div class="register-identity-field">
							<select name="identityType" aria-label="Tipo de documento">
								<option value="V">V-</option>
								<option value="E">E-</option>
								<option value="J">J-</option>
							</select>
							<input name="identity" type="text" autocomplete="off" inputmode="numeric" placeholder="12.345.678" required maxlength="13">
						</div>
					</label>
					<label class="register-field">Contraseña
						<input name="password" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" required minlength="8" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}">
					</label>
					<label class="register-field">Confirmar contraseña
						<input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Repite la contraseña" required minlength="8">
					</label>
					<label class="register-terms">
						<input name="terms" type="checkbox" required>
						<span>Acepto los términos y condiciones y la política de privacidad.</span>
					</label>
					<button type="submit" class="register-submit">Crear cuenta</button>
					<p class="register-status" role="status" aria-live="polite"></p>
				</form>
			</div>
		`;
		const registerStyle = document.createElement('style');
		registerStyle.textContent = `
			#account-register-view .register-form { display:grid;gap:12px; }
			#account-register-view .register-field { display:grid;gap:5px;color:#eee;font-size:.9rem; }
			#account-register-view .register-field input { box-sizing:border-box;width:100%;padding:11px 12px;border:0;border-radius:4px;background:#3b4148;color:#eee;font:inherit; }
			#account-register-view .register-identity-field { display:flex;gap:6px; }
			#account-register-view .register-identity-field select { width:56px;padding:8px;background:#3b4148;color:#eee;border:0;border-radius:0;font:inherit; }
			#account-register-view .register-field input:focus { outline:2px solid #27aae1;background:#434a52; }
			#account-register-view .register-terms { display:flex;align-items:flex-start;gap:8px;font-size:.85rem;line-height:1.4; }
			#account-register-view .register-terms input { margin-top:3px; }
			#account-register-view .register-submit { padding:12px;border:0;border-radius:4px;background:#005a96;color:#eee;font:inherit;font-weight:700;cursor:pointer; }
			#account-register-view .register-status { min-height:1.3em;margin:0;color:#eee;font-size:.85rem; }
		`;
		registerView.appendChild(registerStyle);
		accountDiv.appendChild(registerView);

		const registrationLink = loginView.querySelector('a');
		const accountBackButton = document.getElementById('backBtn');
		const registrationForm = registerView.querySelector('.register-form');
		const registrationPassword = registrationForm.elements.password;
		const registrationConfirmPassword = registrationForm.elements.confirmPassword;
		const registrationPhone = registrationForm.elements.phone;
		const registrationIdentity = registrationForm.elements.identity;
		const registrationIdentityType = registrationForm.elements.identityType;
		const registrationStatus = registerView.querySelector('.register-status');
		let successfulRegistrations = 0;
		const registrationSubmit = registrationForm.querySelector('[type="submit"]');
		const setAccountTitle = title => {
			if (title === 'Cuenta' || title === 'Registro') hideReadyButton();
			const heading = document.querySelector('header h1 strong');
			if (heading) heading.textContent = title;
		};
		const validatePasswordConfirmation = () => {
			registrationConfirmPassword.setCustomValidity(
				registrationConfirmPassword.value && registrationConfirmPassword.value !== registrationPassword.value
					? 'Las contraseñas no coinciden.'
					: ''
			);
		};
		registrationPassword.addEventListener('input', validatePasswordConfirmation);
		registrationConfirmPassword.addEventListener('input', validatePasswordConfirmation);
		registrationPhone.addEventListener('input', () => {
			registrationPhone.setCustomValidity(
				registrationPhone.value && !/^[0-9+(). -]{7,20}$/.test(registrationPhone.value)
					? 'Ingresa un teléfono válido.'
					: ''
			);
		});
		const updateRegistrationIdentityFormat = () => {
			const digits = registrationIdentity.value.replace(/\D/g, '').slice(0, 9);
			registrationIdentity.value = registrationIdentityType.value === 'J'
				? `${digits.slice(0, 8)}${digits.length > 8 ? `-${digits.slice(8)}` : ''}`
				: digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
			registrationIdentity.maxLength = registrationIdentityType.value === 'J' ? 10 : 11;
			registrationIdentity.placeholder = registrationIdentityType.value === 'J' ? '12345678-9' : '12.345.678';
		};
		registrationIdentity.addEventListener('input', updateRegistrationIdentityFormat);
		registrationIdentityType.addEventListener('change', updateRegistrationIdentityFormat);

		registrationLink.addEventListener('click', event => {
			event.preventDefault();
			loginView.hidden = true;
			registerView.hidden = false;
			registrationSubmit.disabled = successfulRegistrations >= 2;
			registrationStatus.textContent = successfulRegistrations >= 2
				? 'El registro ya fue utilizado.'
				: '';
			if (accountBackButton) {
				accountBackButton.removeAttribute('data-role');
				accountBackButton.style.display = 'inline-block';
				setHidden(accountBackButton, false);
			}
			setAccountTitle('Registro');
			registrationForm.elements.name.focus();
		});
		registrationForm.addEventListener('submit', event => {
			event.preventDefault();
			if (successfulRegistrations >= 2) {
				registrationSubmit.disabled = true;
				registrationStatus.textContent = 'El registro ya fue utilizado.';
				return;
			}
			validatePasswordConfirmation();
			registrationPhone.dispatchEvent(new Event('input'));
			updateRegistrationIdentityFormat();
			if (!registrationForm.reportValidity()) return;
			const submitButton = registrationSubmit;
			if (submitButton.disabled) return;
			submitButton.disabled = true;

			const registrationData = {
				name: registrationForm.elements.name.value.trim(),
				username: registrationForm.elements.username.value.trim(),
				email: registrationForm.elements.email.value.trim(),
				phone: registrationForm.elements.phone.value.trim(),
				identity: registrationIdentity.value.trim(),
				identityType: registrationIdentityType.value,
				password: registrationPassword.value
			};
			const loadingOverlay = document.createElement('div');
			loadingOverlay.setAttribute('role', 'status');
			loadingOverlay.setAttribute('aria-label', 'Procesando registro');
			loadingOverlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.8);z-index:199;display:flex;justify-content:center;align-items:center;';
			const spinner = document.createElement('i');
			spinner.className = 'fa fa-spinner fa-spin';
			spinner.style.cssText = 'color:white;font-size:4rem;';
			spinner.setAttribute('aria-hidden', 'true');
			loadingOverlay.appendChild(spinner);
			document.body.appendChild(loadingOverlay);

			setTimeout(() => {
				try {
					const loginForm = accountDiv.querySelector('form');
					if (!loginForm) throw new Error('No se encontró la pantalla de Cuenta.');

					loginView.hidden = false;
					registerView.hidden = true;
					setAccountTitle('Cuenta');
					window._cinexAccountData = registrationData;
					loginForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

					const accountDetails = document.getElementById('account_2');
					if (!accountDetails) throw new Error('No se pudo abrir la pantalla de Cuenta.');
					const personalInputs = accountDetails.querySelectorAll('.form5-row.row-5 input');
					[registrationData.name, registrationData.username, registrationData.email, registrationData.phone]
						.forEach((value, index) => {
							if (personalInputs[index]) personalInputs[index].value = value;
						});
					const identitySelect = accountDetails.querySelector('.form5-row.row-3 select[name="identityType"]');
					const identityInput = accountDetails.querySelector('.form5-row.row-3 input[name="identity"]');
					if (identitySelect) identitySelect.value = registrationData.identityType;
					if (identityInput) identityInput.value = registrationData.identity;

					successfulRegistrations += 1;
					registrationStatus.textContent = '';
				} catch (error) {
					console.error('No se pudo completar el registro:', error);
					registerView.hidden = false;
					loginView.hidden = true;
					setAccountTitle('Registro');
					registrationStatus.textContent = 'No se pudo abrir la Cuenta. Inténtalo nuevamente.';
					submitButton.disabled = false;
				} finally {
					loadingOverlay.remove();
				}
			}, 2000);
		});

		// When the login form inside `#account` is submitted, open an independent overlay
		try {
			const loginForm = accountDiv.querySelector('form');
			if (loginForm) {
				loginForm.addEventListener('submit', function (ev) {
					ev && ev.preventDefault && ev.preventDefault();
					// avoid creating multiple overlays
					if (document.getElementById('account_2')) return;
					try {
						// create overlay panel (behaves like other clone-detail-panel overlays)
						const overlay = document.createElement('div');
						overlay.id = 'account_2';
						overlay.className = 'clone-detail-panel';
						overlay.style.zIndex = 160;

						// clone the visible content so the overlay is independent
						const innerClone = accountDiv.cloneNode(true);
						// set the clone container id to `account_2` so the existing CSS rules apply
						innerClone.id = 'account_2';
						// remove inline positioning styles from the cloned container so it is positioned by the overlay
						try { innerClone.removeAttribute('style'); } catch (e) {}

						// If the cloned content contains a <style> element with rules scoped to #account,
						// update those rules to target #account_2 so the visual appearance is preserved.
						try {
							const styleEl = innerClone.querySelector('style');
							if (styleEl && styleEl.textContent) {
								styleEl.textContent = styleEl.textContent.replace(/#account/g, '#account_2');
							}
						} catch (e) {}

						// suffix internal ids and update label 'for' attributes to avoid collisions
						Array.from(innerClone.querySelectorAll('[id]')).forEach(function (el) {
							const old = el.id;
							if (!old) return;
							const neu = old + '-2';
							el.id = neu;
						});
						Array.from(innerClone.querySelectorAll('label[for]')).forEach(function (lab) {
							const f = lab.getAttribute('for');
							if (f) lab.setAttribute('for', f + '-2');
						});

						// append the cloned content inside the overlay's detail-content wrapper
						const detailContent = document.createElement('div');
						detailContent.className = 'clone-detail-content';
						// Build 7 rows inside the detail content as requested
						// Row 1: centered text, square image, then another text below
						// Rows 2..7: simple rows; rows 2,4,6 have background color #27aae1
						try {
							for (let r = 1; r <= 7; r++) {
								const row = document.createElement('div');
								row.className = 'account2-row';
								// base styles for a row
								row.style.boxSizing = 'border-box';
								row.style.width = '100%';
								row.style.display = 'flex';
								row.style.alignItems = 'center';
								row.style.justifyContent = 'center';
								// alternate rows 2,4,6 color
								if (r === 2 || r === 4 || r === 6) {
									row.style.backgroundColor = '#27aae1';
									row.style.color = '#fff';
									// add class to enforce left alignment and other styles via CSS
									row.classList.add('sep');
								}

								if (r === 1) {
									// vertical stack: title, square image, subtitle
									const stack = document.createElement('div');
									stack.style.display = 'flex';
									stack.style.flexDirection = 'column';
									stack.style.alignItems = 'center';
									stack.style.gap = '8px';
									// top text
									const topText = document.createElement('div');
									topText.textContent = 'Cinex app';
									topText.style.fontWeight = '700';
									topText.style.fontSize = '1.1rem';
									topText.style.textAlign = 'center';
									topText.style.color = 'rgb(39, 170, 225)';
									// image square
									const img = document.createElement('img');
									img.src = 'images/cinex.jpg';
									img.alt = '';
									img.style.width = '120px';
									img.style.height = '120px';
									img.style.objectFit = 'cover';
									img.style.borderRadius = '6px';
									img.style.display = 'block';
									// bottom text
									const bottomText = document.createElement('div');
									bottomText.textContent = 'Version: 1.0.0';
									bottomText.style.fontSize = '0.95rem';
									bottomText.style.textAlign = 'center';
									bottomText.style.color = 'inherit';

									stack.appendChild(topText);
									stack.appendChild(img);
									stack.appendChild(bottomText);
									row.appendChild(stack);
								} else {
									// Row 2 contains the registered user information.
									if (r === 2) {
										row.innerHTML = '<strong>Información de cuenta</strong>';
									}
									// Row 3: copy the exact structure of form_5's Row 5 (Personal info)
									else if (r === 3) {
										// create a form5-like row with grid of labels and inputs
										const form5Row = document.createElement('div');
										form5Row.className = 'form5-row row-5';
										form5Row.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
										const personalLabels = ['Nombre:', 'Usuario:', 'e-mail:', 'Teléfono:', 'Contraseña:'];
										personalLabels.forEach(text => {
											const label = document.createElement('strong');
											label.textContent = text;
											const input = document.createElement('input');
											input.type = text === 'Contraseña:' ? 'password' : 'text';
											input.autocomplete = 'off';
											if (text === 'e-mail:') {
												input.style.width = '120px';
											} else if (text === 'Teléfono:') {
												input.style.width = '100px';
											} else if (text === 'Contraseña:') {
												input.style.width = '120px';
											} else {
												input.style.width = '160px';
											}
											form5Row.appendChild(label);
											if (text === 'Contraseña:') {
												input.name = 'accountPassword';
												const passwordField = document.createElement('div');
												passwordField.style.cssText = 'display:flex;align-items:center;gap:2px;min-width:0;';
												const visibilityButton = document.createElement('button');
												visibilityButton.type = 'button';
												visibilityButton.className = 'account-password-toggle';
												visibilityButton.setAttribute('aria-label', 'Mostrar contraseña');
												visibilityButton.title = 'Mostrar contraseña';
												visibilityButton.hidden = true;
												visibilityButton.style.cssText = 'display:none;flex:0 0 auto;padding:1px;border:0;background:transparent;color:#005a96;font-size:1.1rem;cursor:pointer;';
												visibilityButton.innerHTML = '<i class="fa fa-lock" aria-hidden="true"></i>';
												visibilityButton.addEventListener('click', () => {
													if (input.disabled) return;
													const showPassword = input.type === 'password';
													input.type = showPassword ? 'text' : 'password';
													visibilityButton.setAttribute('aria-label', showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
													visibilityButton.title = showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña';
													visibilityButton.innerHTML = `<i class="fa ${showPassword ? 'fa-unlock-alt' : 'fa-lock'}" aria-hidden="true"></i>`;
												});
												passwordField.append(input, visibilityButton);
												form5Row.appendChild(passwordField);
											} else {
												form5Row.appendChild(input);
											}
										});
										const accountData = window._cinexAccountData || {};
										const personalValues = [accountData.name, accountData.username, accountData.email, accountData.phone, accountData.password];
										form5Row.querySelectorAll('input').forEach((input, index) => {
											input.value = personalValues[index] || '';
										});
										createAccountEditButton(form5Row, 'Modificar');
											// append the specialized form5Row instead of the default row
											detailContent.appendChild(form5Row);
											// skip appending the generic row below
											continue;
									}
									else if (r === 4) {
											// separator matching form_5 row 2 text
											row.innerHTML = '<strong>Datos de tarjeta</strong>';
									} else if (r === 6) {
										row.innerHTML = '<strong>Historial de Compra</strong>';
									} else if (r === 7) {
										const history = document.createElement('div');
										history.id = 'account-purchase-history';
										history.style.cssText = 'width:100%;max-height:100%;overflow-y:auto;display:grid;align-content:start;';
										row.style.display = 'block';
										renderAccountPurchaseHistory(history);
										const historyContent = document.createElement('div');
										historyContent.style.cssText = 'display:flex;flex-direction:column;align-items:stretch;width:100%;';
										const logoutButton = document.createElement('button');
										logoutButton.type = 'button';
										logoutButton.textContent = 'Cerrar Sesión';
										logoutButton.style.cssText = 'align-self:center;margin:12px 0;padding:8px 18px;border:0;border-radius:4px;background:#27aae1;color:#fff;font:inherit;cursor:pointer;';
										logoutButton.addEventListener('click', () => {
											if (logoutButton.disabled) return;
											logoutButton.disabled = true;
											const loadingOverlay = document.createElement('div');
											loadingOverlay.setAttribute('role', 'status');
											loadingOverlay.setAttribute('aria-label', 'Cerrando sesión');
											loadingOverlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.8);z-index:199;display:flex;justify-content:center;align-items:center;';
											const spinner = document.createElement('i');
											spinner.className = 'fa fa-spinner fa-spin';
											spinner.style.cssText = 'color:white;font-size:4rem;';
											spinner.setAttribute('aria-hidden', 'true');
											loadingOverlay.appendChild(spinner);
											document.body.appendChild(loadingOverlay);

											setTimeout(() => {
												const headerBack = document.getElementById('backBtn');
												if (headerBack && headerBack._accountOverlayRemover) {
													headerBack.removeEventListener('click', headerBack._accountOverlayRemover);
													delete headerBack._accountOverlayRemover;
													if (headerBack._prevAccountOverlayHandler) {
														headerBack.addEventListener('click', headerBack._prevAccountOverlayHandler);
														delete headerBack._prevAccountOverlayHandler;
													}
												}
												overlay.remove();
												setHidden(accountDiv, false);
												accountDiv.style.pointerEvents = '';
												if (accountBackButton) {
													accountBackButton.style.display = 'none';
													setHidden(accountBackButton, true);
												}
												setAccountTitle('Cuenta');
												loadingOverlay.remove();
											}, 2000);
										});
										historyContent.append(history, logoutButton);
										row.appendChild(historyContent);
									} else {
										const txt = document.createElement('div');
										txt.textContent = 'Fila ' + r;
										txt.style.fontSize = '1rem';
										txt.style.textAlign = 'center';
										txt.style.color = 'inherit';
										row.appendChild(txt);
									}
								}
									// After building the generic row (except when we continued for r===3),
									// if this iteration corresponds to r===5 we need to replace the generic row
									// with the credit-card inputs (copy of form_5 row3).
									if (r === 5) {
										// Build an element that exactly matches form_5's Row 3 (credit card inputs)
										const form5Row3 = document.createElement('div');
										form5Row3.className = 'form5-row row-3';
										form5Row3.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
										const cardLabels = ['Numero de Tarjeta:', 'CVV:', 'Vence:', 'Cédula de Identidad:'];
										cardLabels.forEach(text => {
											const label = document.createElement('strong');
											label.textContent = text;
											const input = document.createElement('input');
											input.type = 'text';
											if (text === 'CVV:') {
												input.style.width = '60px';
											} else if (text === 'Vence:') {
												input.style.width = '70px';
											} else if (text === 'Cédula de Identidad:') {
												input.style.width = '100%';
												input.name = 'identity';
											} else {
												input.style.width = '100%';
											}
											form5Row3.appendChild(label);
											if (text === 'Cédula de Identidad:') {
												const identityField = document.createElement('div');
												identityField.style.cssText = 'display:flex;align-items:center;gap:6px;min-width:0;';
												const identityType = document.createElement('select');
												identityType.name = 'identityType';
												identityType.setAttribute('aria-label', 'Tipo de documento');
												[['V', 'Venezolano'], ['E', 'Extranjero'], ['J', 'RIF de empresa']].forEach(([value, description]) => {
													const option = document.createElement('option');
													option.value = value;
													option.textContent = `${value}-`;
													option.title = description;
													identityType.appendChild(option);
												});
												identityType.style.cssText = 'width:42px;flex:0 0 42px;box-sizing:border-box;padding:0 2px;border:1px solid #777;border-radius:0;appearance:auto;background-image:linear-gradient(to right, transparent calc(100% - 15px), #777 calc(100% - 15px), #777 calc(100% - 14px), transparent calc(100% - 14px));';
												identityField.append(identityType, input);
												form5Row3.appendChild(identityField);
											} else {
												form5Row3.appendChild(input);
											}
										});
										const accountData = window._cinexAccountData || {};
										const identityType = form5Row3.querySelector('select[name="identityType"]');
										const identityInput = form5Row3.querySelector('input[name="identity"]');
										if (identityType) identityType.value = accountData.identityType || 'V';
										if (identityInput) identityInput.value = accountData.identity || '';
										createAccountEditButton(form5Row3, 'Cambiar');
										// append the fully constructed form5 row and skip appending the generic `row`
										detailContent.appendChild(form5Row3);
										continue;
									}

								detailContent.appendChild(row);
							}
						} catch (e) {
							// fallback: if anything fails, append cloned children to avoid breaking the overlay
							Array.from(innerClone.childNodes).forEach(function (n) {
								detailContent.appendChild(n.cloneNode(true));
							});
						}

						overlay.appendChild(detailContent);
						// ensure the overlay spans the full width and aligns to the left
						try {
							overlay.style.left = '0';
							overlay.style.right = '0';
							overlay.style.width = '100%';
							overlay.style.padding = '0';
							// make the overlay content stretch to the full width instead of centering
							overlay.style.justifyContent = 'stretch';
							overlay.style.overflow = 'auto';

							// ensure detail content fills the overlay area (no horizontal offset)
							detailContent.style.width = '100%';
							detailContent.style.maxWidth = '100%';
							detailContent.style.boxSizing = 'border-box';
							detailContent.style.padding = '0.5rem';
						} catch (e) {}

						document.querySelector('.device section').appendChild(overlay);

						// animate in like other overlays (form_3 uses this sequence)
						void overlay.offsetWidth;
						overlay.classList.add('in');
						// Ensure header reflects that this is the account overlay (Cuenta)
						try {
							const headerH1 = document.querySelector('header h1');
							if (headerH1) {
								const strong = headerH1.querySelector('strong');
								if (strong) strong.textContent = 'Cuenta'; else headerH1.textContent = 'Cuenta';
							}
						} catch (e) {}
						// make original account not interactive while overlay is open
						try { setHidden(accountDiv, true); accountDiv.style.pointerEvents = 'none'; } catch (e) {}
						// wire header back button to close the overlay and restore the original
						try {
							const headerBack = document.getElementById('backBtn');
							if (headerBack) {
								// save any previous handler so we can restore it
								headerBack._prevAccountOverlayHandler = headerBack._accountClickHandler || null;
								const removeOverlay = function (e) {
									if (e) { e.preventDefault && e.preventDefault(); e.stopPropagation && e.stopPropagation(); }
									overlay.classList.remove('in');
									setTimeout(function () {
										try { overlay.parentNode && overlay.parentNode.removeChild(overlay); } catch (er) {}
										try { setHidden(accountDiv, false); accountDiv.style.pointerEvents = ''; } catch (er) {}
										// restore previous back handler if any
										try {
											if (headerBack._prevAccountOverlayHandler) {
												headerBack.addEventListener('click', headerBack._prevAccountOverlayHandler);
											}
										} catch (er) {}
									}, 340);
									headerBack.removeEventListener('click', removeOverlay);
								};
								// remove prior stored handler (if set via other flows) to avoid duplication
								try { if (headerBack._prevAccountOverlayHandler) headerBack.removeEventListener('click', headerBack._prevAccountOverlayHandler); } catch (er) {}
								headerBack.addEventListener('click', removeOverlay);
								// keep a reference so other UI (footer icons) can also remove the overlay
								try { headerBack._accountOverlayRemover = removeOverlay; } catch (e) {}
							}
						} catch (er) {}
					} catch (err) { /* ignore overlay creation errors */ }
				});
			}
		} catch (err) { /* ignore */ }
	}

	// Close account_2 with the same animation but to the RIGHT when any footer icon is clicked
	try {
		const footerLinks = Array.from(document.querySelectorAll('.footer-link'));
		function closeAccount2ViaFooter() {
			const overlay = document.getElementById('account_2');
			if (!overlay) return;
			try {
				overlay.classList.remove('in');
			} catch (e) {}
			// restore original account if present
			try {
				const accountDiv = document.getElementById('account');
				if (accountDiv) { setHidden(accountDiv, false); accountDiv.style.pointerEvents = ''; }
			} catch (e) {}

			// If headerBack stored a remover, remove its listener
			try {
				const headerBack = document.getElementById('backBtn');
				if (headerBack && headerBack._accountOverlayRemover) {
					try { headerBack.removeEventListener('click', headerBack._accountOverlayRemover); } catch (er) {}
					headerBack._accountOverlayRemover = null;
				}
			} catch (e) {}

			// remove the overlay after the CSS transition (match 320ms used by panels)
			setTimeout(() => { try { overlay.parentNode && overlay.parentNode.removeChild(overlay); } catch (e) {} }, 340);
		}
		footerLinks.forEach(fl => {
			// attach but do not prevent default so existing footer behavior still runs
			fl.addEventListener('click', function () {
				closeAccount2ViaFooter();
			});
		});
	} catch (e) {}

	function showFormatoView() {
		// Si la vista ya existe, no hacer nada.
		if (document.getElementById('formato')) return;
	
		// Ocultar otras vistas si están abiertas
		hideAccountView();
		hideCinesView();
		hideEstrenosView();
		const form2 = document.getElementById('form_2');
		if (form2) setHidden(form2, true);

		// Ocultar todos los botones del header
		hideAllHeaderButtons();

		// Set header title
		try {
			const headerH1 = document.querySelector('header h1');
			if (headerH1) {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = 'Formato'; else headerH1.textContent = 'Formato';
			}
		} catch (e) { /* ignore */ }
	
		const formatoDiv = document.createElement('div');
		formatoDiv.id = 'formato';
		formatoDiv.style.cssText = `
			position: absolute;
			top: 0;
			left: 0;
			width: 100%;
			height: 100%;
			background-color: white;
			z-index: 150;
			padding: 0 1rem;
			box-sizing: border-box;
			overflow-y: auto;
			display: flex;
			flex-direction: column;
			gap: 0;
			align-items: center;
		`;
	
		// 2 filas con una imagen cada una: 3D arriba y 4DX abajo.
		const imageSources = ['./iconos/3D.avif', './iconos/4DX.avif'];
		const formatSlots = [];
		imageSources.forEach((src, index) => {
			const slot = document.createElement('div');
			slot.style.cssText = `
				flex: 1 1 0;
				width: 100%;
				min-height: 0;
				display: flex;
				align-items: center;
				justify-content: center;
				position: relative;
				z-index: 1;
			`;
			const img = document.createElement('img');
			img.src = src;
			img.style.cssText = `
				width: ${index === 0 ? '55%' : '70%'};
				max-width: ${index === 0 ? '190px' : '240px'};
				height: ${index === 0 ? '130px' : '160px'};
				object-fit: contain;
				border-radius: 10px;
				cursor: pointer;
			`;
			img.addEventListener('click', () => showFormatMoviesView(index));
			slot.appendChild(img);
			formatSlots.push(slot);
			formatoDiv.appendChild(slot);
		});

		const upperImageBackground = document.createElement('div');
		upperImageBackground.setAttribute('aria-hidden', 'true');
		upperImageBackground.style.cssText = `
			position: absolute;
			top: 0;
			right: 0;
			left: 0;
			background: #fff;
			z-index: 0;
			pointer-events: none;
		`;
		formatoDiv.insertBefore(upperImageBackground, formatSlots[0]);

		const lowerImageBackground = document.createElement('div');
		lowerImageBackground.setAttribute('aria-hidden', 'true');
		lowerImageBackground.style.cssText = `
			position: absolute;
			top: 0;
			right: 0;
			bottom: 0;
			left: 0;
			background: #010101;
			z-index: 0;
			pointer-events: none;
		`;
		formatoDiv.insertBefore(lowerImageBackground, formatSlots[1]);
	
		document.querySelector('.device section').appendChild(formatoDiv);
		const lowerSlotTop = formatSlots[1].offsetTop;
		upperImageBackground.style.height = `${lowerSlotTop}px`;
		lowerImageBackground.style.top = `${lowerSlotTop}px`;

		function showFormatMoviesView(formatIndex) {
			if (document.getElementById('cinex-format-movies-view')) return;

			const formatTitle = formatIndex === 0 ? '3D' : '4DX';
			const movieTitle = `Películas ${formatTitle}`;
			const moviesByFormat = [
				[
					['30diasdenoche.avif', '30 días de noche'],
					['accidente.avif', 'Accidente'],
					['anaconda.avif', 'Anaconda'],
					['apaches.avif', 'Apaches'],
					['arde.avif', 'Arde'],
					['aviones2.avif', 'Aviones 2'],
					['blancanieves.avif', 'Blancanieves'],
					['brooklyn.avif', 'Brooklyn'],
					['catedraldelmar.avif', 'La catedral del mar'],
					['cinderella.avif', 'Cinderella'],
					['cities.avif', 'Cities'],
					['colegas.avif', 'Colegas']
				],
				[
					['costadelsol.avif', 'Costa del Sol'],
					['creed.avif', 'Creed'],
					['crimson_peak.avif', 'Crimson Peak'],
					['elcontinental.avif', 'El Continental'],
					['elgransantoro.avif', 'El gran Santoro'],
					['elincidente.avif', 'El incidente'],
					['elnudo.avif', 'El nudo'],
					['elpacto.avif', 'El pacto'],
					['entertainment.avif', 'Entertainment'],
					['espias.avif', 'Espías'],
					['estoyvivo.avif', 'Estoy vivo'],
					['fariña.avif', 'Fariña']
				]
			];
			const movies = moviesByFormat[formatIndex];
			const movieView = document.createElement('div');
			movieView.id = 'cinex-format-movies-view';
			movieView.dataset.headerTitle = formatTitle;
			movieView.style.cssText = 'position:absolute;inset:0;z-index:2;box-sizing:border-box;overflow-y:auto;padding:12px;background:#fff;display:flex;flex-direction:column;align-items:center;';

			const formatImage = document.createElement('img');
			formatImage.src = imageSources[formatIndex];
			formatImage.alt = `Formato ${formatTitle}`;
			if (formatIndex === 0) {
				const threeDBackground = document.createElement('div');
				threeDBackground.setAttribute('aria-hidden', 'true');
				threeDBackground.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:112px;background:#fff;z-index:0;pointer-events:none;';

				const threeDImageArea = document.createElement('div');
				threeDImageArea.style.cssText = 'position:relative;z-index:1;display:flex;align-items:center;justify-content:center;width:100%;height:100px;flex:none;transform:translateY(-6px);';
				formatImage.style.cssText = 'display:block;width:120px;height:80px;object-fit:contain;flex:none;';
				threeDImageArea.appendChild(formatImage);
				movieView.append(threeDBackground, threeDImageArea);
			} else {
				formatImage.style.cssText = 'display:block;position:relative;z-index:1;width:140px;height:100px;object-fit:contain;flex:none;transform:translateY(-6px);';
				movieView.appendChild(formatImage);

				const fourDxBackground = document.createElement('div');
				fourDxBackground.setAttribute('aria-hidden', 'true');
				const imageTop = parseFloat(movieView.style.padding);
				fourDxBackground.style.cssText = `position:absolute;top:0;right:0;height:${imageTop + parseFloat(formatImage.style.height)}px;left:0;z-index:0;background:#010101;pointer-events:none;`;
				movieView.appendChild(fourDxBackground);
			}

			const title = document.createElement('h2');
			title.textContent = movieTitle;
			title.style.cssText = 'position:relative;z-index:1;margin:4px 0 20px;text-align:center;font-size:1.1rem;';
			movieView.appendChild(title);

			const movieGrid = document.createElement('div');
			movieGrid.style.cssText = 'position:relative;z-index:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0.5rem;width:100%;';
			movies.forEach(([file, movieTitle]) => {
				const movie = document.createElement('div');
				movie.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:0.5rem;width:100%;margin-bottom:10px;text-align:center;font-size:0.8rem;';

				const poster = document.createElement('img');
				poster.src = `images/peliculas/${file}`;
				poster.alt = `Portada de ${movieTitle}`;
				poster.style.cssText = 'display:block;width:100%;height:110px;object-fit:cover;border-radius:3px;';

				const name = document.createElement('div');
				name.textContent = movieTitle;
				name.style.fontWeight = 'bold';
				movie.append(poster, name);
				movieGrid.appendChild(movie);
			});
			movieView.appendChild(movieGrid);
			formatoDiv.appendChild(movieView);

			const header = document.querySelector('.device header');
			const headerTitle = header && header.querySelector('h1 strong');
			if (headerTitle) headerTitle.textContent = formatTitle;

			const backButton = document.createElement('button');
			backButton.type = 'button';
			backButton.id = 'formatoMovies-backBtn';
			backButton.textContent = 'Atrás';
			backButton.style.cssText = 'position:absolute;left:0.75rem;top:50%;transform:translateY(-50%);margin-top:10px;background:transparent;border:1px solid rgba(255,255,255,0.9);color:rgba(255,255,255,0.9);padding:0.35rem 0.7rem;border-radius:0.35rem;font-size:0.85rem;cursor:pointer;z-index:151;';
			backButton.addEventListener('click', () => {
				movieView.remove();
				backButton.remove();
				if (headerTitle) headerTitle.textContent = 'Formato';
			});
			if (header) header.appendChild(backButton);
		}
	}

	function goToMainForm() {
		try {
			hideEstrenosView();
			hideCinesView();
			hideAccountView();
			hideFormatoView();
			// Cierra todos los formularios superpuestos (form_3 en adelante)
			['form_6', 'form_5', 'form_4', 'form_3'].forEach(id => {
				const form = document.getElementById(id);
				if (form) {
					form.classList.remove('in');
					setTimeout(() => {
						try { form.parentNode && form.parentNode.removeChild(form); } catch (err) {}
					}, 320);
				}
			});
	
			// Elimina todos los botones de encabezado temporales
			['form6-backBtn', 'form6-contBtn', 'form5-backBtn', 'form5-contBtn', 'continuarBtn'].forEach(id => {
				const btn = document.getElementById(id);
				if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
			});
	
			// Si form_2 (Cartelera) existe, lo eliminamos.
			const form2 = document.getElementById('form_2');
			if (form2 && form2.parentNode) {
				form2.parentNode.removeChild(form2);
				savedSummaryForm = null;
			}
	
			// Mostramos el formulario principal (el de Cines)
			const originalForm = document.querySelector('form');
			if (originalForm) {
				setHidden(originalForm, false);
				originalForm.style.display = '';
			}
	
			// Restauramos los botones del formulario principal
			handleBackAction();
	
			// Restaura el título del header a "Ciudad"
			const headerH1Strong = document.querySelector('header h1 strong');
			if (headerH1Strong) {
				headerH1Strong.textContent = 'Ciudad';
			}

		} catch (err) {
			console.error("Error in goToMainForm:", err);
		}
	}
	
	function goToForm2() {
		try {
			// El recibo solo se cierra con "Listo"; no navegar fuera de esta pantalla.
			if (document.getElementById('form_6')) return;

			// Volver a Cartelera descarta toda la reserva que esté abierta.
			['form_5', 'asientos-panel', 'form_4', 'form_3'].forEach(id => {
				const form = document.getElementById(id);
				if (form && form.parentNode) form.parentNode.removeChild(form);
			});
			['form6-backBtn', 'form6-contBtn', 'form5-backBtn', 'form5-contBtn', 'asientos-backBtn', 'asientos-contBtn', 'continuarBtn'].forEach(id => {
				const btn = document.getElementById(id);
				if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
			});
			const mainBackButton = document.getElementById('backBtn');
			if (mainBackButton) {
				if (mainBackButton._form3Click) mainBackButton.removeEventListener('click', mainBackButton._form3Click);
				if (mainBackButton._form4Click) mainBackButton.removeEventListener('click', mainBackButton._form4Click);
				mainBackButton.removeEventListener('click', handleBackAction);
				mainBackButton.addEventListener('click', handleBackAction);
				mainBackButton.textContent = 'Atras';
				mainBackButton.dataset.role = 'back';
				mainBackButton.disabled = false;
				mainBackButton.style.display = 'inline-block';
				setHidden(mainBackButton, false);
			}

			// Si form_2 existe (incluso si está oculto), lo mostramos y salimos.
			const form2 = document.getElementById('form_2');
			if (form2) {
				hideEstrenosView();
				hideCinesView();
				hideAccountView();
				hideFormatoView();
				setHidden(form2, false);
				const backButton = document.getElementById('backBtn');
				if (backButton) {
					backButton.dataset.role = 'back';
					backButton.disabled = false;
					backButton.style.display = 'inline-block';
					setHidden(backButton, false);
					backButton.removeEventListener('click', handleBackAction);
					backButton.addEventListener('click', handleBackAction);
				}
				// Restore header to 'Cartelera'
				try {
					const headerH1 = document.querySelector('header h1');
					if (headerH1) {
						const strong = headerH1.querySelector('strong');
						if (strong) strong.textContent = 'Cartelera'; else headerH1.textContent = 'Cartelera';
					}
				} catch (e) { /* ignore */ }
				return;
			}
	
			// Si form_2 no existe, lo creamos desde cero.
			hideEstrenosView();
			hideCinesView();
			hideAccountView();
			hideFormatoView();
			// Asegurarse de que el formulario original esté visible para que el botón 'listo' funcione.
			const originalForm = document.querySelector('form');
			if (originalForm && originalForm.style.display === 'none') {
				originalForm.style.display = '';
			}

			// Simula el clic en el botón "Listo" para generar form_2
			const ready = document.getElementById('readyBtn');
			if (ready && !ready.disabled) {
				ready.click();
			}
		} catch (err) { console.error("Error in goToForm2:", err); }
	}

	const labels = Array.from(document.querySelectorAll('.city-labels label'));
	const radios = Array.from(document.querySelectorAll('input[name="Cities"]'));

		// Find an example panel to clone (type-panel template) if exists.
		// If there is no HTML template (we removed it to avoid duplicate placeholder rows),
		// create an in-memory template so the restore logic continues to work.
		let examplePanel = document.querySelector('.type-panel');
		if (!examplePanel) {
			examplePanel = document.createElement('div');
			examplePanel.className = 'type-panel';
			// the script will populate panel contents from data later; keep the template empty
			// and hidden by default when cloned/inserted via setHidden.
		}

	// Ensure each label has an associated panel immediately after it; if not, clone examplePanel or create empty panel
	labels.forEach(label => {
		const next = label.nextElementSibling;
		if (!next || !next.classList.contains('doppio-panel') && !next.classList.contains('type-panel')) {
			let panel;
			if (examplePanel) panel = examplePanel.cloneNode(true);
			else panel = document.createElement('div');
			panel.classList.remove('doppio-panel');
			panel.classList.add('type-panel');
			setHidden(panel, true);
			// clear id/classes from cloned panel rows if any
			labels[0].parentNode.insertBefore(panel, label.nextSibling);
		} else {
			// normalize class name
			if (next.classList.contains('doppio-panel')) {
				next.classList.remove('doppio-panel');
				next.classList.add('type-panel');
			}
		}
	});

	// Initialize ARIA state on all rows (ensure predictable starting state)
	const allRows = Array.from(document.querySelectorAll('.type-panel .row'));
	allRows.forEach(r => {
		if (!r.hasAttribute('tabindex')) r.setAttribute('tabindex', '0');
		if (!r.hasAttribute('aria-checked')) r.setAttribute('aria-checked', 'false');
		if (!r.hasAttribute('role')) r.setAttribute('role', 'checkbox');
	});

	// Generic click handler to toggle panels/radios (store handler reference so it can be removed later)
	labels.forEach(label => {
		const handler = function (e) {
			console.debug('[label handler attached] label=', label.getAttribute('for'));
			e.preventDefault();
			const forId = label.getAttribute('for');
			console.debug('[label click] forId=', forId);
			const radio = document.getElementById(forId);
			const panel = label.nextElementSibling && label.nextElementSibling.classList.contains('type-panel') ? label.nextElementSibling : null;
			console.debug('[label click] wasChecked radio=', radio && radio.checked, 'panelExists=', !!panel);
			if (!radio) return;
			const wasChecked = radio.checked;

			const labelsContainer = document.querySelector('.city-labels');
			const formEl = label.closest('form');

			if (wasChecked) {
				// collapse
				radio.checked = false;
				label.classList.remove('expanded');
				if (panel) {
					panel.classList.remove('open');
					// hide from AT and prevent focus inside
					setHidden(panel, true);
				}
				// nothing else to do when collapsing
			} else {
				// open this and close others
				radios.forEach(r => r.checked = false);
				document.querySelectorAll('.city-labels label.expanded').forEach(l => l.classList.remove('expanded'));
				document.querySelectorAll('.type-panel.open').forEach(p => p.classList.remove('open'));

				radio.checked = true;
				label.classList.add('expanded');
				if (panel) {
					// make panel available to AT and allow focus inside
					setHidden(panel, false);
					panel.classList.add('open');
				}
				// scroll the form so the opened panel is visible using the main form scrollbar
				if (panel && formEl) {
					// allow CSS class application then scroll
					setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
				}
			}
			// dispatch change for any existing listeners
			radio.dispatchEvent(new Event('change', { bubbles: true }));
		};
		label.addEventListener('click', handler);
		label._cityClickHandler = handler;
	});

	// Handle row selection (checkmark) inside any type-panel using event delegation
	const labelsNav = document.querySelector('.city-labels');
	if (labelsNav) {
		labelsNav.addEventListener('click', function (e) {
			const row = e.target.closest('.type-panel .row');
			if (!row) return;
			// toggle checked state
			row.classList.toggle('checked');
			// set ARIA state for accessibility
			const isChecked = row.classList.contains('checked');
			row.setAttribute('aria-checked', isChecked ? 'true' : 'false');
			// update ready button enabled state
			updateReadyButton();
		});

		// keyboard support: toggle with Enter or Space
		labelsNav.addEventListener('keydown', function (e) {
			const row = e.target.closest('.type-panel .row');
			if (!row) return;
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				row.classList.toggle('checked');
				row.setAttribute('aria-checked', row.classList.contains('checked') ? 'true' : 'false');
				// update ready button on keyboard toggle
				updateReadyButton();
			}
		});
	}

// Ready button enable/disable logic
function updateReadyButton() {
    const ready = document.getElementById('readyBtn');
    if (!ready) return;
    const anyChecked = !!document.querySelector('.type-panel .row.checked');
    ready.disabled = !anyChecked;
}

// ensure initial state on load
updateReadyButton();

// "Listo" button behavior: create an independent summary form, then collapse/remove panels from the original
const readyBtn = document.getElementById('readyBtn');
if (readyBtn) {
	readyBtn.addEventListener('click', function () {
		// if no selections, do nothing
		const anyChecked = document.querySelector('.type-panel .row.checked');
		if (!anyChecked) return;

		const originalForm = document.querySelector('form');

		// Guardar el estado de las filas seleccionadas antes de limpiar los paneles
		window._savedSelectedLocations = [];
		const checkedRows = document.querySelectorAll('.type-panel .row.checked');
		checkedRows.forEach(row => {
			window._savedSelectedLocations.push(row.textContent.trim());
		});

		// Si no hay selecciones, no hacer nada (aunque el botón debería estar deshabilitado)
		if (window._savedSelectedLocations.length === 0) {
			const anyChecked = document.querySelector('.type-panel .row.checked');
			if (!anyChecked) return;
		}


		window._savedRowSelections = {};
		labels.forEach(label => {
			const panel = label.nextElementSibling && label.nextElementSibling.classList.contains('type-panel') ? label.nextElementSibling : null;
			if (panel) {
				const rows = Array.from(panel.querySelectorAll('.row'));
				window._savedRowSelections[label.getAttribute('for')] = rows.map(row => row.classList.contains('checked'));
			}
		});

		// Create an independent CLONE of the entire original form so it's visually identical but separate
		if (originalForm && originalForm.parentNode) {
			// deep clone the form
			const clone = originalForm.cloneNode(true);

			// helper: append a suffix to all ids inside the clone and update label 'for' attributes
			const suffix = '-clone';
			const elementsWithId = clone.querySelectorAll('[id]');
			elementsWithId.forEach(el => {
				const oldId = el.getAttribute('id');
				const newId = oldId + suffix;
				el.setAttribute('id', newId);
			});
			// update labels inside the clone that reference ids via 'for'
			const labelsInClone = clone.querySelectorAll('label[for]');
			labelsInClone.forEach(l => {
				const oldFor = l.getAttribute('for');
				if (oldFor) l.setAttribute('for', oldFor + suffix);
			});

			// ensure the cloned form has its own buttons not interfering by ID
			const readyInClone = clone.querySelector('#readyBtn' + suffix) || clone.querySelector('#readyBtn');
			const backInClone = clone.querySelector('#backBtn' + suffix) || clone.querySelector('#backBtn');
			if (readyInClone) readyInClone.id = 'readyBtn' + suffix;
			if (backInClone) backInClone.id = 'backBtn' + suffix;

			// insert the clone after original and hide the original
			originalForm.parentNode.insertBefore(clone, originalForm.nextSibling);
			// identify the cloned form so it can be referenced separately
			clone.id = 'form_2';
			clone.setAttribute('data-form-id', 'form_2');
			// save reference to the cloned summary form for later removal
			savedSummaryForm = clone;
			// activate the Cartelera footer icon immediately when form_2 opens
			try { activateFooterByLabel('Cartelera'); } catch (err) { /* ignore */ }

			// show footer icons when the cloned summary form is visible
			try {
				const deviceEl = document.querySelector('.device');
				if (deviceEl) deviceEl.classList.add('show-footer-icons');
			} catch (err) { /* ignore */ }

			// --- Customization for cloned form: replace each label's inner text with a 3-column row (image | text | arrow) ---
			try {
				const clonedLabels = clone.querySelectorAll('.city-labels label');
				const coverImages = [
					'images/covers/avengers_ultron.avif',
					'images/covers/intensa_mente.avif',
					'images/covers/jurassic_world.avif',
					'images/covers/mad_max.avif',
					'images/covers/minions.avif',
					'images/covers/mission_impossible_SN.avif',
					'images/covers/pixels.avif',
					'images/covers/the_visit.avif'
				];


				// Keep only the first 8 labels and their corresponding inputs
				if (clonedLabels.length > 8) {
					for (let i = 8; i < clonedLabels.length; i++) {
						const labelToRemove = clonedLabels[i];
						const forId = labelToRemove.getAttribute('for');
						if (forId) {
							const radioToRemove = clone.querySelector(`#${forId}`);
							// Also remove the associated panel if it exists
							const panelToRemove = labelToRemove.nextElementSibling;
							if (panelToRemove && panelToRemove.classList.contains('type-panel')) {
								panelToRemove.remove();
							}
							if (radioToRemove) radioToRemove.remove();
						}
						labelToRemove.remove();
					}
				}
				// After removing extra labels, get the updated list
				const finalLabels = clone.querySelectorAll('.city-labels label');
				if (finalLabels.length > 0) {
					// Remove the bottom border from the last label to eliminate the extra line
					finalLabels[finalLabels.length - 1].style.borderBottom = 'none';
				}
				finalLabels.forEach((clonedLabel, index) => {
					try {
						// determine original label id by removing -clone suffix if present
						const forAttr = clonedLabel.getAttribute('for') || '';
						const originalId = forAttr.endsWith('-clone') ? forAttr.slice(0, -6) : forAttr;

						// remove existing inline spans/text nodes inside clone label
						Array.from(clonedLabel.querySelectorAll('span, .clone-left-content, .clone-row')).forEach(n => n.remove());

						// create left rect (image container)
						const leftRect = document.createElement('span');
						leftRect.className = 'clone-left-rect-6x3';
						leftRect.setAttribute('aria-hidden', 'true');

						// get image src from original label if available
						const originalLabel = document.querySelector('label[for="' + originalId + '"]');
						const imgSrc = originalLabel && originalLabel.getAttribute('data-img-src');
						if (coverImages[index]) {
							const img = document.createElement('img');
							img.setAttribute('src', coverImages[index]);
							img.setAttribute('alt', '');
							leftRect.appendChild(img);
						} else {
							// Usar la imagen de ejemplo como placeholder
							const img = document.createElement('img');
							img.setAttribute('src', 'images/example.svg');
							img.setAttribute('alt', 'placeholder');
							leftRect.appendChild(img);
						}

						// create the row container (3 columns)
						const row = document.createElement('div');
						row.className = 'clone-row';

						// create the text element: use configured movie titles for the cloned labels
						const textEl = document.createElement('div');
						textEl.className = 'clone-left-text';
						const movieTitles = [
							'Avengers: Age of Ultron',
							'Inside Out',
							'Jurassic World',
							'Mad Max: Fury Road',
							'Minions',
							'Mission Impossible (Rogue Nation)',
							'Pixels',
							'The Visit'
						];
						textEl.textContent = movieTitles[index] || 'Movie Title';

						// create arrow element
						const arrowEl = document.createElement('span');
						arrowEl.className = 'clone-arrow';
						arrowEl.setAttribute('aria-hidden', 'true');
						arrowEl.textContent = '>';

						// assemble row
						row.appendChild(leftRect);
						row.appendChild(textEl);
						row.appendChild(arrowEl);

						// hide the original pseudo-arrow for this cloned label
						clonedLabel.classList.add('no-pseudo-arrow');

						// insert row as the first child of the cloned label
						clonedLabel.insertBefore(row, clonedLabel.firstChild);
					} catch (innerErr) {
						console.debug('[clone customization] error customizing cloned label', innerErr);
					}
				});
			} catch (err) {
				console.debug('[clone customization] error customizing cloned labels', err);
			}
			// Make .clone-row inside the cloned form clickable and keyboard-accessible
			try {
				// Delegate clicks inside the cloned form to the corresponding label/input
				clone.addEventListener('click', function (ev) {
					const row = ev.target.closest && ev.target.closest('.clone-row');
					if (!row) return;
					const lbl = row.closest('label');
					if (!lbl) return;
					const forId = lbl.getAttribute('for');

					// prevent double-activation while animating
					if (clone._animatingCloneRows) return;

					// NOTE: original behavior animated clone rows to the left by adding
					// the `clone-rows-hidden` class. That produced an unwanted slide
					// animation of the cloned summary (`form_2`). To disable that left
					// animation while preserving the rest of the flow, we keep the
					// _animatingCloneRows guard but do NOT add the class that triggers
					// the CSS transform/transition.
					clone._animatingCloneRows = true;

					const allRows = Array.from(clone.querySelectorAll('.clone-row'));
					const rowIndex = allRows.indexOf(row);
					const doAfterAnimation = () => {
						try {
							// create an independent detail screen (form_3) that overlays the UI
							// We DO NOT slide the original clone/form_2; we leave it in place so its
							// vertical scrollbar remains visible and fixed. form_3 is an overlay
							// that animates in from the right.
							const detail = document.createElement('div');
							detail.className = 'clone-detail-panel';
							detail.id = 'form_3';
							detail.style.zIndex = 75; // Above form_2
							detail.setAttribute('data-form-id', 'form_3');

							const detailContent = document.createElement('div');
							detailContent.className = 'clone-detail-content';

							// duplicate the row (leftRect + text) inside the detail content
							const dup = row.cloneNode(true);
							// remove arrow if present
							const dupArrow = dup.querySelector('.clone-arrow');
							if (dupArrow) dupArrow.parentNode && dupArrow.parentNode.removeChild(dupArrow);
							// make sure the duplicated elements are visible
							dup.classList.remove('checked');
							dup.setAttribute('role', 'group');
							// Forzar la imagen a 'no seleccionada' en form_3
							try {
								const leftRect = dup.querySelector('.clone-left-rect-6x3');
								if (leftRect) {
									// Eliminar cualquier imagen previa
									while (leftRect.firstChild) {
										leftRect.removeChild(leftRect.firstChild);
									}
									// Obtener la imagen de la fila original de form_2 y usarla en form_3
									const originalImg = row.querySelector('.clone-left-rect-6x3 img');
									const imgSrc = originalImg ? originalImg.src : 'images/example.svg';
									const img = document.createElement('img');
									img.setAttribute('src', imgSrc);
									img.setAttribute('alt', 'Poster de la película');
									leftRect.appendChild(img);
									// Hacer la imagen interactiva
									leftRect.style.pointerEvents = 'auto';
									leftRect.setAttribute('tabindex', '0');
									leftRect.setAttribute('role', 'button');
									leftRect.addEventListener('click', function (e) {
										e.stopPropagation();
										e.preventDefault();
										const movieTitle = row.querySelector('.clone-left-text')?.textContent.trim() || 'Película';
										openMovieSynopsis(movieTitle, imgSrc, leftRect);
									});
									leftRect.addEventListener('keydown', function (e) {
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
											leftRect.click();
										}
									});
								}
								// make the whole duplicated row inert to pointer events, then enable only the image
								try { dup.style.pointerEvents = 'none'; } catch (e) {}
								const leftText = dup.querySelector('.clone-left-text');
								if (leftText) {
									leftText.style.pointerEvents = 'none';
									leftText.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); });
									leftText.addEventListener('keydown', function (e) { e.stopPropagation(); });
								}
								// Modificar el texto "lorem ipsum" y añadir la información adicional.
								try {
									const textContainer = dup.querySelector('.clone-left-text');
									if (textContainer) {
										const mainText = textContainer.textContent;
										textContainer.textContent = '';
										const title = document.createElement('strong');
										title.style.cssText = 'display:block;font-size:0.95em;line-height:1;text-transform:none;';
										title.textContent = mainText;
										textContainer.appendChild(title);

										const movieInformation = {
											'Avengers: Age of Ultron': {
												genre: 'Acción, aventura y sci-fi',
												rating: 'PG-13 (EE.UU.)',
												runtime: '141 minutos',
												release: '30 de abril de 2015'
											},
											'Inside Out': {
												genre: 'Animación, aventura y comedia',
												rating: 'PG (EE.UU.)',
												runtime: '95 minutos',
												release: '19 de junio de 2015'
											},
											'Jurassic World': {
												genre: 'Acción, aventura y sci-fi',
												rating: 'PG-13 (EE.UU.)',
												runtime: '124 minutos',
												release: '12 de junio de 2015'
											},
											'Mad Max: Fury Road': {
												genre: 'Acción, aventura y sci-fi',
												rating: 'R (EE.UU.)',
												runtime: '120 minutos',
												release: '15 de mayo de 2015'
											},
											'Minions': {
												genre: 'Animación, aventura y comedia',
												rating: 'PG (EE.UU.)',
												runtime: '91 minutos',
												release: '10 de julio de 2015'
											},
											'Mission Impossible (Rogue Nation)': {
												genre: 'Acción, aventura y suspenso',
												rating: 'PG-13 (EE.UU.)',
												runtime: '131 minutos',
												release: '31 de julio de 2015'
											},
											'Pixels': {
												genre: 'Acción, comedia y sci-fi',
												rating: 'PG-13 (EE.UU.)',
												runtime: '105 minutos',
												release: '23 de julio de 2015'
											},
											'The Visit': {
												genre: 'Terror, misterio y suspenso',
												rating: 'PG-13 (EE.UU.)',
												runtime: '94 minutos',
												release: '20 de noviembre de 2015'
											}
										};
										const movieInfo = movieInformation[mainText] || {
											genre: 'No disponible',
											rating: 'No verificada',
											runtime: 'No disponible',
											release: 'No disponible'
										};
										const extraInfo = document.createElement('div');
										extraInfo.className = 'clone-extra-info';
										extraInfo.style.cssText = 'font-size:0.75em;margin-top:8px;line-height:1.25;text-transform:none;font-weight:400;';
										[
											['Género', movieInfo.genre],
											['Censura', movieInfo.rating],
											['Estreno', movieInfo.release],
											['Duración', movieInfo.runtime]
										].forEach(([labelText, valueText]) => {
											const line = document.createElement('div');
											const label = document.createElement('strong');
											label.textContent = `${labelText}: `;
											const value = document.createElement('span');
											value.style.fontSize = '0.9em';
											value.textContent = valueText;
											line.append(label, value);
											extraInfo.appendChild(line);
										});
										textContainer.appendChild(extraInfo);
									}
								} catch(err) { /* ignorar */ }
							} catch (err) { /* ignore */ }
							detailContent.appendChild(dup);

						// create a vertical rows container and place detailContent as the FIRST row
						const bottom = document.createElement('div');
						bottom.className = 'clone-detail-bottom';

						// FIRST row: keep the existing .clone-detail-content intact and as-is
						bottom.appendChild(detailContent);

						// SECOND row: 3 columns
						const row1 = document.createElement('div');
						row1.className = 'cdb-row cdb-row-3cols';
						// Personalizar los textos de las columnas
						const colTexts = ['Hoy', '24/10/15', '25/10/15'];
						for (let i = 0; i < 3; i++) {
							const col = document.createElement('div');
							col.className = 'cdb-col';
							col.textContent = colTexts[i];
							row1.appendChild(col);
						}

						// make columns interactive: center text already handled via CSS
						const cols = Array.from(row1.querySelectorAll('.cdb-col'));
						cols.forEach((col, idx) => {
							col.setAttribute('tabindex', '0');
							col.setAttribute('role', 'button');
							// initialize first column as active
							if (idx === 0) col.classList.add('active');
							col.addEventListener('click', function (e) {
								e.stopPropagation();
								const wasActive = col.classList.contains('active');
								// toggle active class: ensure only one active at a time
								cols.forEach(c => c.classList.remove('active'));
								col.classList.add('active');

								// Si se hizo clic en un botón que no estaba activo, actualizar el grid.
								if (!wasActive) {
									try {
										const grid = document.querySelector('#form_3 .cdb-grid');
										if (grid) {
											const dayOffsetMinutes = idx * 60;
											grid.querySelectorAll('.cdb-small-btn').forEach(button => {
												const baseTime = button.dataset.baseShowtime || button.dataset.originalLabel || '';
												const timeMatch = baseTime.match(/^(\d{1,2}):(\d{2})(\s*(am|pm))?$/i);
												let showtime = baseTime;

												if (timeMatch) {
													let minutes = Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
													const meridiem = timeMatch[4];
													if (meridiem) {
														minutes %= 12 * 60;
														if (meridiem.toLowerCase() === 'pm') minutes += 12 * 60;
													}
													minutes = (minutes + dayOffsetMinutes) % (24 * 60);
													const hours24 = Math.floor(minutes / 60);
													const minutePart = String(minutes % 60).padStart(2, '0');

													if (meridiem) {
														const hours12 = hours24 % 12 || 12;
														const meridiemText = meridiem === meridiem.toUpperCase()
															? (hours24 < 12 ? 'AM' : 'PM')
															: (hours24 < 12 ? 'am' : 'pm');
														showtime = `${hours12}:${minutePart}${timeMatch[3].startsWith(' ') ? ' ' : ''}${meridiemText}`;
													} else {
														const hoursText = timeMatch[1].length > 1
															? String(hours24).padStart(2, '0')
															: String(hours24);
														showtime = `${hoursText}:${minutePart}`;
													}
												}

												button.classList.remove('purchased');
												button.innerHTML = showtime;
												button.dataset.originalLabel = showtime;
												button.setAttribute('aria-label', `Comprar función ${showtime} ${button.closest('.cdb-grid-cell')?.nextElementSibling?.querySelector('.cdb-grid-img')?.dataset.format || ''}`.trim());
												button.setAttribute('aria-pressed', 'false');
											});
											grid.style.transition = 'opacity 0.15s ease-in-out';
											grid.style.opacity = '0.5';
											setTimeout(() => {
												grid.style.opacity = '1';
											}, 150);
										}
									} catch (err) { console.error('Error updating showtimes for selected date:', err); }
								}
							});
							col.addEventListener('keydown', function (e) {
								if (e.key === 'Enter' || e.key === ' ') {
									e.preventDefault();
									col.click();
								}
							});
						});

						// THIRD row: replace textarea with a grid div (2 columns x 6 rows)
						const row2 = document.createElement('div');
						row2.className = 'cdb-row cdb-row-single';

						const grid = document.createElement('div');
						grid.className = 'cdb-grid';

						// Create a top info row that spans both columns: background #005a96 and right-aligned strong text
						try {
							const topRow = document.createElement('div');
							topRow.className = 'cdb-grid-toprow';
							// ensure it spans both grid columns
							topRow.style.gridColumn = '1 / -1';
							topRow.style.backgroundColor = '#005a96';
							topRow.style.color = '#fff';
							topRow.style.display = 'flex';
							topRow.style.alignItems = 'center';
							// align text to the LEFT as requested
							topRow.style.justifyContent = 'flex-start';
							topRow.style.boxSizing = 'border-box';
							topRow.style.minHeight = '28px';
							topRow.style.height = 'auto';
							topRow.style.padding = '4px 12px';
							topRow.style.lineHeight = '1.25';
							topRow.style.whiteSpace = 'normal';
							const topStrong = document.createElement('strong');
							topStrong.textContent = 'Texto aqui';
							topRow.appendChild(topStrong);
							grid.appendChild(topRow);
						} catch (err) { /* ignore top row creation errors */ }
						const selectedLocations = window._savedSelectedLocations || [];
						const cinemaLocations = selectedLocations.length ? selectedLocations : ['Cine'];
						const formatOptions = [
							{ src: './iconos/4DX.avif', label: 'Formato 4DX' },
							{ src: './iconos/3D.avif', label: 'Formato 3D' },
							{ src: './iconos/digital.avif', label: 'Formato Digital' }
						];
						const cinemaFormats = cinemaLocations.map(() => ({
							has4DX: Math.random() < 0.5,
							has3D: Math.random() < 0.75
						}));
						if (cinemaFormats.length > 1) {
							const everyCinemaHas4DX = cinemaFormats.every(cinema => cinema.has4DX);
							const noCinemaHas4DX = cinemaFormats.every(cinema => !cinema.has4DX);
							if (everyCinemaHas4DX || noCinemaHas4DX) {
								const index = Math.floor(Math.random() * cinemaFormats.length);
								cinemaFormats[index].has4DX = !everyCinemaHas4DX;
							}
							const digitalOnlyIndex = cinemaFormats.findIndex(cinema => !cinema.has4DX);
							cinemaFormats[digitalOnlyIndex].has3D = false;
							const otherCinemaIndex = cinemaFormats.findIndex((_, index) => index !== digitalOnlyIndex);
							cinemaFormats[otherCinemaIndex].has3D = true;
						}
						const formatRows = cinemaLocations.flatMap((_, cinemaIndex) =>
							formatOptions
								.filter(format =>
									(format.label !== 'Formato 4DX' || cinemaFormats[cinemaIndex].has4DX) &&
									(format.label !== 'Formato 3D' || cinemaFormats[cinemaIndex].has3D)
								)
								.map(format => ({ cinemaIndex, format }))
						);
						const numRowsToCreate = formatRows.length;
						const gridRows = ['28px'];
						for (let rowIndex = 0; rowIndex < numRowsToCreate; rowIndex++) {
							gridRows.push('105px');
							if (rowIndex < numRowsToCreate - 1) {
								gridRows.push(formatRows[rowIndex].cinemaIndex === formatRows[rowIndex + 1].cinemaIndex
									? '1px'
									: '28px');
							}
						}
						grid.style.gridTemplateRows = gridRows.join(' ');
						const fitCinemaHeader = (header, trackIndex) => {
							const name = header.querySelector('strong');
							const style = getComputedStyle(header);
							const verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
							gridRows[trackIndex] = `${Math.max(28, Math.ceil(name.getBoundingClientRect().height + verticalPadding))}px`;
							grid.style.gridTemplateRows = gridRows.join(' ');
						};

						// Show the same cinema's times once for each available format.
						for (let rowIndex = 0; rowIndex < numRowsToCreate; rowIndex++) {
							const { cinemaIndex, format } = formatRows[rowIndex];
							// LEFT column cell (editable)
							const leftCell = document.createElement('div');
							leftCell.className = 'cdb-grid-cell cdb-grid-left';
							leftCell.setAttribute('aria-label', `Horarios ${format.label} ${selectedLocations[cinemaIndex] || ''}`.trim());
							leftCell.dataset.cinema = selectedLocations[cinemaIndex] || selectedLocations[0] || 'Cine';
							// Create 6 small action buttons arranged in 3 rows x 2 cols for every format.
							// The button labels can be provided from HTML in two ways (priority order):
							// 1) JSON in the originating label's `data-btns` attribute. This can be either
							//    - an array of 6 strings (applies to all rows), or
							//    - an array of 6-element arrays (one array per row) and we pick the one for current rowIndex.
							// 2) Hidden `.btn-source` spans inside the originating label (one span per button) grouped per row
							// If none provided, fallback to numeric labels 1..6.
							let btnLabelsForRow = null;
							try {
								// try JSON data attribute on the originating label (lbl variable in outer scope)
								const rawBtns = lbl && lbl.getAttribute && lbl.getAttribute('data-btns');
								if (rawBtns) {
									const parsed = JSON.parse(rawBtns);
									if (Array.isArray(parsed)) {
										// if nested arrays, try to select the row-specific array
										if (parsed.length > 0 && Array.isArray(parsed[0]) && parsed[cinemaIndex] && Array.isArray(parsed[cinemaIndex])) {
											btnLabelsForRow = parsed[cinemaIndex];
										} else if (parsed.length >= 6 && typeof parsed[0] === 'string') {
											btnLabelsForRow = parsed.slice(0, 6);
										}
									}
								}
							} catch (err) {
								btnLabelsForRow = null;
							}
							if (!btnLabelsForRow) {
								// try `.btn-source` spans inside the original label (six spans expected)
								try {
									const btnSourceContainer = lbl && lbl.querySelector && lbl.querySelector('.btn-source');
									if (btnSourceContainer) {
										const spans = Array.from(btnSourceContainer.querySelectorAll('span'));
										// if there are 6 spans, use them for all formats; if there are 6*6 spans, pick the block for this cinema
										if (spans.length === 6) btnLabelsForRow = spans.map(s => s.textContent.trim());
										else if (spans.length === 36) {
											btnLabelsForRow = spans.slice(cinemaIndex * 6, cinemaIndex * 6 + 6).map(s => s.textContent.trim());
										}
									}
								} catch (err) { /* ignore */ }
							}
							// fallback to defaults
							if (!btnLabelsForRow || !Array.isArray(btnLabelsForRow) || btnLabelsForRow.length < 6) {
								// Default times for buttons when no HTML configuration is provided
								btnLabelsForRow = ['9:00am', '12:30pm', '2:30pm', '4:30pm', '6:30pm', '8:30pm'];
							}
							const priorSchedules = formatRows
								.slice(0, rowIndex)
								.filter(row => row.cinemaIndex === cinemaIndex)
								.map(row => row.showtimes.join('|'));
							let showtimes = [];
							for (let attempt = 0; attempt < 10; attempt++) {
								const shuffledTimes = [...btnLabelsForRow];
								for (let i = shuffledTimes.length - 1; i > 0; i--) {
									const swapIndex = Math.floor(Math.random() * (i + 1));
									[shuffledTimes[i], shuffledTimes[swapIndex]] = [shuffledTimes[swapIndex], shuffledTimes[i]];
								}
								const count = Math.min(shuffledTimes.length, 3 + Math.floor(Math.random() * 3));
								const candidate = shuffledTimes
									.slice(0, count)
									.sort((a, b) => btnLabelsForRow.indexOf(a) - btnLabelsForRow.indexOf(b));
								if (!priorSchedules.includes(candidate.join('|'))) {
									showtimes = candidate;
									break;
								}
							}
							if (showtimes.length === 0) {
								showtimes = [...btnLabelsForRow].slice(0, Math.max(3, btnLabelsForRow.length - 1));
							}
							formatRows[rowIndex].showtimes = showtimes;
							const timeRowCount = Math.ceil(showtimes.length / 2);
							gridRows[1 + rowIndex * 2] = `${Math.max(105, 105 + (timeRowCount - 2) * 33)}px`;
							grid.style.gridTemplateRows = gridRows.join(' ');

							const leftBtnGrid = document.createElement('div');
							leftBtnGrid.className = 'cdb-left-btn-grid';
							for (let r = 0; r < Math.ceil(showtimes.length / 2); r++) {
								const rowDiv = document.createElement('div');
								rowDiv.className = 'cdb-left-btn-row';
								for (let c = 0; c < 2; c++) {
									const idxBtn = r * 2 + c;
									if (!showtimes[idxBtn]) continue;
									const btn = document.createElement('button');
									btn.type = 'button';
									btn.className = 'cdb-small-btn';
									btn.setAttribute('aria-label', `Comprar función ${showtimes[idxBtn]} ${format.label}`);
									const originalLabel = showtimes[idxBtn];
									// store original label so we can restore it when toggling
									btn.dataset.originalLabel = originalLabel;
									btn.dataset.baseShowtime = originalLabel;
									btn.textContent = originalLabel;
									// click handler: toggle purchased state (green Comprar <-> original)
									btn.addEventListener('click', function (e) {
										e.stopPropagation();
										e.preventDefault();
										try {
											// Keep the loading state active until the next screen is ready.
											if (btn.classList.contains('processing')) {
												return;
											}

											const isPurchased = btn.classList.contains('purchased');
											if (isPurchased) {
												btn.dispatchEvent(new Event('purchaseConfirmed'));
												return;
											} else {
												// Antes de poner este botón como 'purchased',
												// buscar cualquier otro botón que ya lo esté y revertirlo.
												try {
													const form3 = document.getElementById('form_3');
													if (form3) {
														const allPurchasedButtons = form3.querySelectorAll('.cdb-small-btn.purchased');
														allPurchasedButtons.forEach(otherBtn => {
															if (otherBtn !== btn) { // No revertir el botón actual
																otherBtn.classList.remove('purchased');
																otherBtn.innerHTML = otherBtn.dataset.originalLabel || '';
																otherBtn.setAttribute('aria-pressed', 'false');
															}
														});
													}
												} catch (err) { /* ignore */ }

												// Ahora, establecer el botón actual como 'purchased'
												btn.classList.add('purchased');
												btn.innerHTML = '<strong>Comprar</strong>';
												btn.setAttribute('aria-pressed', 'true');
											}
										} catch (err) { /* ignore */ }
									});

									// Confirm purchase with a click and keep the loading indicator visible before continuing.
									(function attachPurchaseConfirmation(btnRef) {
										let processingStartTimeout = null;
										// helpers to manage global no-hscroll state (counting to support concurrent processing)
										function addProcessingLock() {
											try {
												window._processingLongPressCount = (window._processingLongPressCount || 0) + 1;
												if (window._processingLongPressCount === 1) document.body.classList.add('no-hscroll');
											} catch (e) {}
										}
										function removeProcessingLock() {
											try {
												window._processingLongPressCount = Math.max(0, (window._processingLongPressCount || 0) - 1);
												if (!window._processingLongPressCount) document.body.classList.remove('no-hscroll');
											} catch (e) {}
										}

										// Start processing only after the Comprar state is confirmed.
										function startProcessing(e) {
											try {
												// ignore right-click/contextmenu
												if (e && e.button === 2) return;
												// only when currently purchased
												if (!btnRef.classList.contains('purchased')) return;
												const form3 = document.getElementById('form_3');
												const movieTitle = form3 && form3.querySelector('.clone-left-text > strong');
												const selectedCinema = form3 && form3.querySelector('.cdb-grid-toprow strong');
												const selectedTimeCell = btnRef.closest('.cdb-grid-cell');
												const selectedFormatCell = selectedTimeCell && selectedTimeCell.nextElementSibling;
												const selectedFormat = selectedFormatCell && selectedFormatCell.querySelector('.cdb-grid-img');
												window._cinexPurchaseDetails = {
													cinema: selectedTimeCell && selectedTimeCell.dataset.cinema
														? selectedTimeCell.dataset.cinema
														: selectedCinema ? selectedCinema.textContent.trim() : (window._savedSelectedLocations || [])[0] || 'Cine',
													movie: movieTitle ? movieTitle.textContent.trim() : 'Película',
													format: selectedFormat ? selectedFormat.dataset.format : 'Formato 3D',
													room: String(Math.floor(Math.random() * 6) + 1),
													showtime: btnRef.dataset.originalLabel || ''
												};
												window._cinexPurchaseDetails.seats = createRoomSeatMap(Number(window._cinexPurchaseDetails.room));
												// Start the loading state immediately after confirming the purchase.
												if (processingStartTimeout) clearTimeout(processingStartTimeout);
												processingStartTimeout = setTimeout(() => {
													processingStartTimeout = null;
													// begin processing state
													try {
														btnRef.classList.add('processing');
														addProcessingLock();
														btnRef.innerHTML = "<i class='fa fa-spinner fa-spin' aria-hidden='true'></i>";
														btnRef.setAttribute('aria-pressed', 'true');
														// Keep the spinner visible for a few seconds before showing form_4.
														if (btnRef._processingTimeout) clearTimeout(btnRef._processingTimeout);
														btnRef._processingTimeout = setTimeout(() => {
															try {
																btnRef.classList.remove('processing');
																btnRef.classList.add('purchased');
																btnRef.innerHTML = '<strong>Comprar</strong>';
																btnRef.setAttribute('aria-pressed', 'true');
																btnRef._processingTimeout = null;
																removeProcessingLock();
																// Mostrar form_4 animado tras 1 segundo
																const form3 = document.getElementById('form_3');
																if (form3 && !document.getElementById('form_4')) {
																	const form4 = document.createElement('div');
																	form4.id = 'form_4';
																	form4.className = 'clone-detail-panel';
																	// Build inner content (confirmation) - header back button will live in the page header
																	const form4Inner = document.createElement('div');
																	// build grid rows so separator rows (2,4,6) are fixed height (28px)
																	const rows = [];
																	for (let r = 1; r <= 8; r++) {
																		// separadores fijos a 28px; filas 1,3,5,7 reducidas a 60px
																		if (r === 1) rows.push('68px');
																		else if (r === 2 || r === 4 || r === 6) rows.push('28px');
																		else if (r === 3 || r === 5 || r === 7) rows.push('50px'); // Altura reducida
																		else rows.push('auto');
																	}
																	form4Inner.style.cssText = 'width:290px;height:100%;max-width:none;background:rgba(0,0,0,0.08);border-radius:8px;padding:0;margin:0;display:grid;';
																	form4Inner.style.gridTemplateRows = rows.join(' ');
																	                                                                const updateTotals = () => {
																																				const form4 = document.getElementById('form_4');
																																				if (!form4) return;

																																				const precios = { ninos: 70, adultos: 100, terceraEdad: 50 };
																																				const ivaUnitario = 16;

																																				const cantNinos = parseInt(form4.querySelector('#counter-ninos')?.textContent || '0', 10);
																																				const cantAdultos = parseInt(form4.querySelector('#counter-adultos')?.textContent || '0', 10);
																																				const cantTerceraEdad = parseInt(form4.querySelector('#counter-tercera-edad')?.textContent || '0', 10);

																																				const totalBoletos = cantNinos + cantAdultos + cantTerceraEdad;

																																				const subtotalNinos = cantNinos * precios.ninos;
																																				const subtotalAdultos = cantAdultos * precios.adultos;
																																				const subtotalTerceraEdad = cantTerceraEdad * precios.terceraEdad;

																																				const subtotal = subtotalNinos + subtotalAdultos + subtotalTerceraEdad;
																																				const ivaTotal = totalBoletos * ivaUnitario;
																																				const totalPagar = subtotal + ivaTotal;
																																				const continueButton = document.getElementById('continuarBtn');
																																				if (continueButton) {
																																					continueButton.disabled = totalBoletos < 1;
																																					continueButton.style.opacity = continueButton.disabled ? '0.5' : '1';
																																					continueButton.style.cursor = continueButton.disabled ? 'not-allowed' : 'pointer';
																																				}

																																				const cantidadBoletosEl = form4.querySelector('#cantidad-boletos');
																																				const precioBoletoEl = form4.querySelector('#precio-boleto');
																																				const subtotalEl = form4.querySelector('#subtotal');
																																				const ivaTotalEl = form4.querySelector('#iva-total');
																																				const aPagarEl = form4.querySelector('#a-pagar');
																																				const totalEl = form4.querySelector('#total');

																																				if (cantidadBoletosEl) cantidadBoletosEl.textContent = totalBoletos;
																																				if (precioBoletoEl) precioBoletoEl.textContent = `Bs. ${subtotal}`;
																																				if (subtotalEl) subtotalEl.textContent = `Bs. ${subtotal}`;
																																				if (ivaTotalEl) ivaTotalEl.textContent = `Bs. ${ivaTotal}`;
																																				if (aPagarEl) aPagarEl.textContent = `Bs. ${totalPagar}`;
																																				if (totalEl) totalEl.textContent = `Bs. ${totalPagar}`;
																																			};
																	
																	                                                                const updateAsientosDisponibles = () => {
																	                                                                    const form4 = document.getElementById('form_4');
																	                                                                    if (!form4) return;
																	                                                                
																	                                                                    let totalBoletos = 0;
																	                                                                    const counters = form4.querySelectorAll('.split-wrap-value');
																	                                                                    counters.forEach(counter => {
																	                                                                        totalBoletos += parseInt(counter.textContent, 10) || 0;
																	                                                                    });
																	                                                                
																	                                                                    const asientosDisponiblesEl = form4.querySelector('#asientos-disponibles');
																	                                                                    if (asientosDisponiblesEl) {
																	                                                                        const seatMap = window._cinexPurchaseDetails?.seats || [];
																	                                                                        const totalSeats = seatMap.length;
																	                                                                        const availableSeats = seatMap.filter(seat => !seat.occupied).length;
																	                                                                        asientosDisponiblesEl.textContent = `${Math.max(0, availableSeats - totalBoletos)}/${totalSeats}`;
																	                                                                    }
																	                                                                };
																	
																	for(let i=1;i<=8;i++){
																	    const fila=document.createElement('div');
																	    fila.className='form4-row';
																	    // base styles for rows
																	    fila.style.cssText='width:100%;height:100%;border-bottom:1px solid #ccc;display:flex;align-items:center;justify-content:center;font-size:16px;background:rgba(255,255,255,0.15);padding:0 1rem;box-sizing:border-box;';
																	    if(i===1){
																	        const purchaseDetails = window._cinexPurchaseDetails || {};
																	        const seatMap = purchaseDetails.seats || [];
																	        const availableSeats = seatMap.filter(seat => !seat.occupied).length;
																	        fila.style.cssText += 'display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;padding:4px 12px;font-size:13px;line-height:1.25;';
																	        fila.innerHTML = `<div><strong>Cine:</strong> <span id="boletos-cine"></span></div><div><strong>Sala:</strong> <span id="boletos-sala"></span></div><div><strong>Asientos disponibles:</strong> <span id="asientos-disponibles" class="asientos">${availableSeats}/${seatMap.length}</span></div>`;
																	        fila.querySelector('#boletos-cine').textContent = purchaseDetails.cinema || 'Cine';
																	        fila.querySelector('#boletos-sala').textContent = purchaseDetails.room || '';
																	    } else if (i===2 || i===4 || i===6) {
																	        // Filas 2, 4 y 6: adaptar su estilo para que coincida con el separator
																	        // usado en form_3, pero SIN crear una nueva combinación de clases.
																	        // Mantener solo la clase 'form4-row' y aplicar estilos idénticos.
																	        fila.className = 'form4-row';
																	        // use new separator color requested for rows 2/4/6
																	        fila.style.backgroundColor = '#27aae1';
																	        fila.style.color = '#fff';
																	        fila.style.display = 'flex';
																	        fila.style.alignItems = 'center';
																	        fila.style.justifyContent = 'flex-start';
																	        fila.style.padding = '0 12px';
																	        fila.style.height = '28px';
																	        fila.style.fontSize = '1rem';
																	        fila.style.boxSizing = 'border-box';
																	        // texto a la izquierda (igual que el sep de form_3)
																	        if (i === 2) fila.innerHTML = '<strong>Niños</strong>';
																	        else if (i === 4) fila.innerHTML = '<strong>Adultos</strong>';
																	        else if (i === 6) fila.innerHTML = '<strong>3ra Edad</strong>';
																	    } else if (i===3 || i===5 || i===7) {
																	        // Filas 3, 5 y 7: deben tener 3 columnas cada una.
																	        // Creamos un grid interno de 3 columnas y añadimos contenido de ejemplo.
																	        fila.style.display = 'block';
																	        fila.style.padding = '0px';
																	        fila.style.background = 'rgba(255,255,255,0.06)';
																	        // inner grid
																	        const innerGrid = document.createElement('div');
																	        innerGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;height:100%;align-items:center;padding: 0px 10px 0px 10px;';
																	        for (let c = 1; c <= 3; c++) {
																	            const col = document.createElement('div');
																	            col.className = 'form4-col';
																	            col.style.cssText = 'display:flex;align-items:center;justify-content:flex-start;font-size:1rem;';
																	            if (c === 1) {
																	                // columna 1: mostrar Precio: y IVA: en strong, cada uno en su línea
																	                col.innerHTML = '<div style="line-height:1.1"><strong style="font-size: 0.85rem;">Precio:</strong><br><strong style="font-size: 0.85rem;">IVA:</strong></div>';
																	            } else if (c === 2) {
																	                col.innerHTML = '<div style="line-height:1.1">Bs. 0<br>Bs. 0</div>';
																	            } else if (c === 3 && (i === 3 || i === 5 || i === 7)) {
																	                // columna 3 en filas 3, 5 y 7: split button (- | +)
																	                const splitWrap = document.createElement('div');
																	                splitWrap.style.cssText = 'display:inline-flex;border:1px solid rgba(0,0,0,0.12);border-radius:4px;overflow:hidden;width:80px;';
																	                // minus button
																	                const minus = document.createElement('button');
																	                minus.type = 'button';
																	                minus.textContent = '-';
																	                minus.setAttribute('aria-label', 'Disminuir');
																	                minus.style.cssText = 'flex:1;height:28px;border:0;background:transparent;cursor:pointer;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;font-size:1.2rem;';
																	                // plus button
																	                const plus = document.createElement('button');
																	                plus.type = 'button';
																	                plus.textContent = '+';
																	                plus.setAttribute('aria-label', 'Aumentar');
																	                plus.style.cssText = 'flex:1;height:28px;border:0;background:transparent;cursor:pointer;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;border-left:1px solid rgba(0,0,0,0.06);font-size:1.2rem;';
																	                // optional display element between buttons (current value)
																	                const val = document.createElement('span');
																	                val.className = 'split-wrap-value';
																	                val.textContent = '0';
																	                val.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;padding:0 8px;min-width:32px;';
																	                // Asignar un ID único a cada contador para el cálculo total
																	                if (i === 3) val.id = 'counter-ninos';
																	                else if (i === 5) val.id = 'counter-adultos';
																	                else if (i === 7) val.id = 'counter-tercera-edad';

																	                // assemble: [minus][val][plus]
																	                splitWrap.appendChild(minus);
																	                splitWrap.appendChild(val);
																	                splitWrap.appendChild(plus);
																	
																	                const updatePrice = () => {
																	                    const n = parseInt(val.textContent, 10) || 0;
																	                    let precioUnitario;
																	                    if (i === 3) {
																	                        precioUnitario = 70;
																	                    } else if (i === 5) {
																	                        precioUnitario = 100;
																	                    } else { // i === 7
																	                        precioUnitario = 50;
																	                    }
																	                    const precio = n * precioUnitario;
																	                    const iva = n * 16; // IVA se mantiene en 16 por boleto
																	                    const col2 = innerGrid.querySelector('.form4-col:nth-child(2)');
																	                    if (col2) {
																	                        col2.innerHTML = `<div style="line-height:1.1">Bs. ${precio}<br>Bs. ${iva}</div>`;
																	                    }
																	                    updateTotals();
																	                    updateAsientosDisponibles();
																	                };
																	
																	                // prevent clicks from bubbling to parent row
																	                minus.addEventListener('click', function (ev) {
																	                    ev && ev.stopPropagation && ev.stopPropagation();
																	                    ev && ev.preventDefault && ev.preventDefault();
																	                    let n = parseInt(val.textContent,10)||0;
																	                    n = Math.max(0,n-1);
																	                    val.textContent = String(n);
																	                    updatePrice();
																	                });
																	                plus.addEventListener('click', function (ev) {
																	                    ev && ev.stopPropagation && ev.stopPropagation();
																	                    ev && ev.preventDefault && ev.preventDefault();
																	                    const seatMap = window._cinexPurchaseDetails?.seats || [];
																	                    const availableSeats = seatMap.filter(seat => !seat.occupied).length;
																	                    const ticketCount = Array.from(form4.querySelectorAll('.split-wrap-value'))
																	                        .reduce((total, counter) => total + (parseInt(counter.textContent, 10) || 0), 0);
																	                    if (ticketCount >= availableSeats) return;
																	                    let n = parseInt(val.textContent,10)||0;
																	                    n = n+1;
																	                    val.textContent = String(n);
																	                    updatePrice();
																	                });
																	                col.appendChild(splitWrap);
																	            } else {
																	                col.textContent = 'Columna ' + c;
																	            }
																	            innerGrid.appendChild(col);
																	        }
																	        fila.appendChild(innerGrid);
																	    } else if (i === 8) {
																	        // Fila 8: aplicar color #005a96 según solicitud
																	        fila.style.backgroundColor = '#27aae1';
																	        fila.style.color = '#fff';
																	        fila.style.display = 'block';
																	        fila.style.padding = '10px 12px';
																	        fila.style.height = '180px';
																	        fila.style.fontSize = '13px';
																	        fila.style.lineHeight = '1.35';
																	        fila.style.boxSizing = 'border-box';
																	        fila.style.borderRadius = '0px 0px 0px 0px';
																	        fila.innerHTML = `
																	            <div style="width:100%;text-align:center;font-weight:bold;font-size:13px;line-height:1.2;margin-bottom:6px;">INFORMACIÓN</div>
																	            <div style="display:grid;grid-template-columns:1fr auto;column-gap:8px;row-gap:2px;width:100%;font-size:13px;line-height:1.35;">
																	                <strong>Cantidad de Boletos:</strong><span id="cantidad-boletos" style="text-align:right;">0</span>
																	                <strong>Precio de Boleto:</strong><span id="precio-boleto" style="text-align:right;">Bs. 0</span>
																	                <strong>Subtotal:</strong><span id="subtotal" style="text-align:right;">Bs. 0</span>
																	                <strong>IVA:</strong><span id="iva-total" style="text-align:right;">Bs. 0</span>
																	                <strong>A Pagar:</strong><span id="a-pagar" style="text-align:right;">Bs. 0</span>
																	                <strong>Total:</strong><span id="total" style="text-align:right;font-weight:bold;">Bs. 0</span>
																	            </div>
																	        `;
																	    } else {
																	        fila.textContent='Fila '+i;
																	    }
																	    form4Inner.appendChild(fila);
																	}																		form4.appendChild(form4Inner);
																	form4.style.zIndex = 80;
																	form4.style.opacity = 1;
																	// insert into DOM
																	form3.parentNode.insertBefore(form4, form3.nextSibling);
																	// Add a "Continuar" control on the header (right side) while form_4 is active
																	try {
																		const header = document.querySelector('header');
																		if (header) {
																			// create continue button if not already present
																			let contBtn = document.getElementById('continuarBtn');
																			if (!contBtn) {
																				contBtn = document.createElement('button');
																				contBtn.id = 'continuarBtn';
																				contBtn.type = 'button';
																				contBtn.textContent = 'Sig.';
																				contBtn.disabled = true;
																				contBtn.style.opacity = '0.5';
																				contBtn.style.cursor = 'not-allowed';
																				// don't set inline layout styles; CSS will position the button absolutely
																				contBtn.setAttribute('aria-hidden', 'false');
																				header.appendChild(contBtn);
																				// make visible and available to AT
																				contBtn.style.display = 'block';
																				try { setHidden(contBtn, false); } catch (e) { /* ignore */ }

																				// click handler: create form_5 and animate it in from the right over form_4
																				let bookingStep = 'tickets';
																				contBtn.addEventListener('click', function (ev) {
																					ev && ev.preventDefault && ev.preventDefault();
																					if (bookingStep === 'tickets') {
																						const seats = document.createElement('div');
																						seats.id = 'asientos-panel';
																						seats.className = 'clone-detail-panel';
																						seats.style.cssText = 'width:100%;height:100%;box-sizing:border-box;padding:0;justify-content:stretch;align-items:stretch;z-index:90;background:rgba(255,255,255,0.98);';
																						const seatsContent = form4.firstElementChild.cloneNode(true);
																						seatsContent.style.gridTemplateRows = '132px 28px minmax(0,1fr)';
																						seatsContent.querySelectorAll('.form4-row').forEach((row, index) => {
																							if (index >= 3) row.remove();
																						});
																						const legendRow = seatsContent.querySelectorAll('.form4-row')[1];
																						if (legendRow) {
																							legendRow.innerHTML = '';
																							legendRow.style.cssText = 'width:100%;height:28px;display:flex;align-items:center;justify-content:space-between;gap:4px;padding:0 8px;box-sizing:border-box;background:#27aae1;color:#fff;';
																							[
																								['./iconos/blue-sit.avif', 'Disponible'],
																								['./iconos/yellow-sit.avif', 'Seleccionado'],
																								['./iconos/gray-sit.avif', 'Ocupado']
																							].forEach(([iconSrc, text]) => {
																								const item = document.createElement('span');
																								item.style.cssText = 'display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-size:10px;';
																								const icon = document.createElement('img');
																								icon.src = iconSrc;
																								icon.alt = '';
																								icon.setAttribute('aria-hidden', 'true');
																								icon.style.cssText = 'width:16px;height:16px;flex:0 0 16px;object-fit:contain;';
																								const label = document.createElement('span');
																								label.textContent = text;
																								item.append(icon, label);
																								legendRow.appendChild(item);
																							});
																						}
																						const seatRow = seatsContent.querySelectorAll('.form4-row')[2];
																						if (seatRow) {
																							seatRow.innerHTML = '';
																							seatRow.style.cssText = 'width:100%;height:100%;min-height:0;box-sizing:border-box;padding:1px 1px 1px 1px;background:rgba(255,255,255,0.15);';
																							const getTicketLimit = () => ['counter-ninos', 'counter-adultos', 'counter-tercera-edad']
																								.reduce((total, id) => total + (parseInt(form4.querySelector(`#${id}`)?.textContent || '0', 10) || 0), 0);
																							const updateSeatSelectionState = () => {
																								const selectedCount = seats.querySelectorAll('.seat-selected').length;
																								const ticketLimit = getTicketLimit();
																								seatGrid.querySelectorAll('button').forEach(seatButton => {
																									if (seatButton.classList.contains('seat-occupied')) {
																										seatButton.disabled = true;
																										return;
																									}
																									const isSelected = seatButton.classList.contains('seat-selected');
																									seatButton.disabled = !isSelected && selectedCount >= ticketLimit;
																									seatButton.style.opacity = seatButton.disabled ? '0.55' : '1';
																									seatButton.style.cursor = seatButton.disabled ? 'default' : 'pointer';
																								});
																								const nextButton = document.getElementById('asientos-contBtn');
																								if (nextButton) {
																									nextButton.disabled = ticketLimit === 0 || selectedCount !== ticketLimit;
																									nextButton.style.opacity = nextButton.disabled ? '0.5' : '1';
																									nextButton.style.cursor = nextButton.disabled ? 'not-allowed' : 'pointer';
																								}
																							};
																							seats._updateSeatSelectionState = updateSeatSelectionState;
																							const seatGrid = document.createElement('div');
																							seatGrid.className = 'seat-grid';
																							seatGrid.style.cssText = 'width:100%;height:100%;max-width:380px;margin:0 auto;display:grid;grid-template-columns:22px repeat(17,minmax(0,1fr));grid-template-rows:repeat(13,minmax(0,1fr)) 22px;gap:3px;box-sizing:border-box;align-content:center;align-items:center;';
																							const roomNumber = Number((window._cinexPurchaseDetails || {}).room);
																							const roomSeats = new Map((window._cinexPurchaseDetails?.seats || [])
																								.map(seat => [`${seat.row}${seat.number}`, seat]));
																							for (const letter of 'MLKJIHGFEDCBA') {
																								const rowLetter = document.createElement('span');
																								rowLetter.textContent = letter;
																								rowLetter.style.cssText = 'display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;';
																								seatGrid.appendChild(rowLetter);
																								for (let number = 1; number <= 17; number++) {
																									const roomSeat = roomSeats.get(`${letter}${number}`);
																									if (!roomSeat) {
																										const emptySeat = document.createElement('span');
																										emptySeat.setAttribute('aria-hidden', 'true');
																										seatGrid.appendChild(emptySeat);
																										continue;
																									}
																									const seat = document.createElement('button');
																									seat.type = 'button';
																									seat.setAttribute('aria-label', `Asiento ${letter}${number}`);
																									seat.setAttribute('aria-pressed', 'false');
																									seat.dataset.row = letter;
																									seat.dataset.number = String(number);
																									seat.style.cssText = 'width:100%;height:100%;min-height:0;padding:0;border:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;';
																									const seatIcon = document.createElement('img');
																									seatIcon.src = './iconos/blue-sit.avif';
																									seatIcon.alt = '';
																									seatIcon.setAttribute('aria-hidden', 'true');
																									seatIcon.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;';
																									seat.appendChild(seatIcon);
																									if (roomSeat.occupied) {
																										seat.classList.add('seat-occupied');
																										seat.setAttribute('aria-label', `Asiento ${letter}${number}, ocupado`);
																										seat.disabled = true;
																										seatIcon.src = './iconos/gray-sit.avif';
																										seat.style.cursor = 'default';
																									}
																									seat.addEventListener('click', function () {
																										const selected = seat.getAttribute('aria-pressed') !== 'true';
																										if (selected) {
																											const selectedCount = seats.querySelectorAll('.seat-selected').length;
																											const ticketLimit = getTicketLimit();
																											if (selectedCount >= ticketLimit) return;
																										}
																										seat.setAttribute('aria-pressed', String(selected));
																										seat.classList.toggle('seat-selected', selected);
																										seatIcon.src = selected ? './iconos/yellow-sit.avif' : './iconos/blue-sit.avif';
																										updateSelectedSeatsSummary();
																										updateSeatSelectionState();
																									});
																									seatGrid.appendChild(seat);
																								}
																							}
																							const corner = document.createElement('span');
																							seatGrid.appendChild(corner);
																							for (let number = 1; number <= 17; number++) {
																								const heading = document.createElement('span');
																								heading.textContent = String(number);
																								heading.style.cssText = 'display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;';
																								seatGrid.appendChild(heading);
																							}
																							seatRow.appendChild(seatGrid);
																							updateSeatSelectionState();
																						}
																						const detailsRow = seatsContent.querySelector('.form4-row');
																						const purchaseDetails = window._cinexPurchaseDetails || {};
																						if (detailsRow) {
																							detailsRow.innerHTML = '';
																							detailsRow.style.cssText = 'width:100%;height:100%;border-bottom:1px solid #ccc;display:grid;grid-template-columns:auto 1fr;align-content:center;align-items:center;gap:3px 8px;font-size:13px;background:rgba(255,255,255,0.15);padding:6px 1rem;box-sizing:border-box;';
																							[
																								['Cinex:', purchaseDetails.cinema || 'Cine'],
																								['Pelicula:', purchaseDetails.movie || 'Película'],
																								['Formato:', purchaseDetails.format || 'Formato 3D'],
																								['Sala:', purchaseDetails.room || ''],
																								['Función:', purchaseDetails.showtime || ''],
																								['Cantidad:', ''],
																								['Butacas:', '']
																							].forEach(([labelText, valueText], index) => {
																								const label = document.createElement('strong');
																								label.textContent = labelText;
																								const value = document.createElement('span');
																								value.textContent = valueText;
																								if (index === 5) value.id = 'asientos-cantidad';
																								if (index === 6) value.id = 'asientos-butacas';
																								detailsRow.append(label, value);
																							});
																						}
																						const updateSelectedSeatsSummary = () => {
																							const summary = seats.querySelector('#asientos-butacas');
																							if (!summary) return;
																							summary.textContent = Array.from(seats.querySelectorAll('.seat-selected'))
																								.map(seat => `${seat.dataset.number}${seat.dataset.row}`)
																								.join(', ');
																						};
																						seats.appendChild(seatsContent);

																						const syncSeats = () => {
																							form4.querySelectorAll('.split-wrap-value').forEach((source, index) => {
																								const target = seats.querySelectorAll('.split-wrap-value')[index];
																								if (target) target.textContent = source.textContent;
																							});
																							form4.querySelectorAll('.form4-row').forEach((source, index) => {
																								const target = seats.querySelectorAll('.form4-row')[index];
																								const sourcePrice = source.querySelector('.form4-col:nth-child(2)');
																								const targetPrice = target && target.querySelector('.form4-col:nth-child(2)');
																								if (sourcePrice && targetPrice) targetPrice.innerHTML = sourcePrice.innerHTML;
																							});
																							['asientos-disponibles', 'cantidad-boletos', 'precio-boleto', 'subtotal', 'iva-total', 'a-pagar', 'total'].forEach(id => {
																								const source = form4.querySelector(`#${id}`);
																								const target = seats.querySelector(`#${id}`);
																								if (source && target) target.textContent = source.textContent;
																							});
																							const totalTickets = Array.from(form4.querySelectorAll('.split-wrap-value'))
																								.reduce((total, counter) => total + (parseInt(counter.textContent, 10) || 0), 0);
																							const ticketCount = seats.querySelector('#asientos-cantidad');
																							const childTickets = parseInt(form4.querySelector('#counter-ninos')?.textContent || '0', 10) || 0;
																							const adultTickets = parseInt(form4.querySelector('#counter-adultos')?.textContent || '0', 10) || 0;
																							const seniorTickets = parseInt(form4.querySelector('#counter-tercera-edad')?.textContent || '0', 10) || 0;
																							if (ticketCount) {
																								const selectedTypes = [
																									{ label: 'Niños', quantity: childTickets },
																									{ label: 'Adultos', quantity: adultTickets },
																									{ label: '3ra Edad', quantity: seniorTickets }
																								].filter(ticket => ticket.quantity > 0)
																									.map(ticket => `${ticket.label}: ${ticket.quantity}`);
																								ticketCount.textContent = selectedTypes.length
																									? `${totalTickets} (${selectedTypes.join(', ')})`
																									: String(totalTickets);
																							}
																						};
																						seats.querySelectorAll('.split-wrap-value').forEach((target, index) => {
																							const source = form4.querySelectorAll('.split-wrap-value')[index];
																							if (!source) return;
																							target.parentElement.querySelectorAll('button').forEach((button, buttonIndex) => {
																								button.addEventListener('click', function (clickEvent) {
																									clickEvent.preventDefault();
																									clickEvent.stopPropagation();
																									const sourceButton = source.parentElement.querySelectorAll('button')[buttonIndex];
																									if (sourceButton) sourceButton.click();
																									syncSeats();
																								});
																							});
																						});
																						syncSeats();
																						form4.parentNode.insertBefore(seats, form4.nextSibling);
																						void seats.offsetWidth;
																						seats.classList.add('in');
																						bookingStep = 'seats';

																						const header = document.querySelector('header');
																						const backButton = document.getElementById('backBtn');
																						if (backButton) {
																							backButton._prevDisplay = backButton.style.display;
																							backButton.style.display = 'none';
																							try { setHidden(backButton, true); } catch (e) {}
																						}
																						contBtn._prevDisplay = contBtn.style.display;
																						contBtn.style.display = 'none';
																						try { setHidden(contBtn, true); } catch (e) {}

																						const seatsBack = document.createElement('button');
																						seatsBack.id = 'asientos-backBtn';
																						seatsBack.type = 'button';
																						seatsBack.textContent = 'Atras';
																						header.appendChild(seatsBack);
																						seatsBack.style.display = 'block';
																						try { setHidden(seatsBack, false); } catch (e) {}
																						seatsBack.addEventListener('click', function (clickEvent) {
																							clickEvent.preventDefault();
																							bookingStep = 'tickets';
																							seats.classList.remove('in');
																							setTimeout(() => {
																								if (seats.parentNode) seats.remove();
																							}, 320);
																							[backButton, contBtn].forEach(button => {
																								if (!button) return;
																								button.style.display = 'block';
																								button.disabled = false;
																								button.removeAttribute('aria-hidden');
																								try { setHidden(button, false); } catch (e) {}
																							});
																							seatsBack.remove();
																							seatsNext.remove();
																							const title = document.querySelector('header h1 strong');
																							if (title) title.textContent = 'Boletos';
																						});

																						const seatsNext = document.createElement('button');
																						seatsNext.id = 'asientos-contBtn';
																						seatsNext.type = 'button';
																						seatsNext.textContent = 'Sig.';
																						seatsNext.disabled = true;
																						header.appendChild(seatsNext);
																						seatsNext.style.display = 'block';
																						try { setHidden(seatsNext, false); } catch (e) {}
																						if (seats._updateSeatSelectionState) seats._updateSeatSelectionState();
																						seatsNext.addEventListener('click', function (clickEvent) {
																							clickEvent.preventDefault();
																							updateSelectedSeatsSummary();
																							bookingStep = 'payment';
																							seatsBack.style.display = 'none';
																							seatsNext.style.display = 'none';
																							try { setHidden(seatsBack, true); setHidden(seatsNext, true); } catch (e) {}
																							contBtn.click();
																						});
																						const title = document.querySelector('header h1 strong');
																						if (title) title.textContent = 'Asientos';
																						return;
																					}

																					['asientos-backBtn', 'asientos-contBtn'].forEach(id => {
																						const button = document.getElementById(id);
																						if (button) { button.style.display = 'none'; try { setHidden(button, true); } catch (e) {} }
																					});
																					// avoid double-creation
																					if (document.getElementById('form_5')) return;
																					const f5 = document.createElement('div');
																					f5.id = 'form_5'; // Este es el contenedor principal de form_5
																					f5.className = 'clone-detail-panel';
																					f5.style.zIndex = 95; // above form_4 (which is 80)
																					f5.style.opacity = 1;
																					f5.style.width = '100%'; // Asegurar que ocupe el ancho completo
																					f5.style.boxSizing = 'border-box'; // Incluir padding en el ancho
																					f5.style.padding = '0px'; // Incluir padding en el ancho
																					const inner = document.createElement('div');
																					inner.className = 'form5-content';
																					inner.style.cssText = 'width:100%;height:100%;max-width:none;box-sizing:border-box;background:rgba(255,255,255,0.98);padding:0;margin:0;overflow-y: scroll;grid-template-rows:auto 28px auto 28px auto 28px 1fr auto;';
																					
																					// Row 1: repeat the selected booking details shown on the seats screen.
																					const detailsBackground = document.createElement('div');
																					detailsBackground.className = 'form5-details-background';
																					detailsBackground.style.cssText = 'position:absolute;inset:-20px -8px;z-index:0;background:rgba(0,0,0,0.08);border-radius:8px 8px 0 0;';
																					detailsBackground.setAttribute('aria-hidden', 'true');
																					const detailsWrapper = document.createElement('div');
																					detailsWrapper.style.cssText = 'position:relative;width:calc(100% - 16px);margin:20px auto;';
																					const row1 = document.createElement('div');
																					row1.className = 'form5-row row-1';
																					row1.style.cssText = 'position:relative;z-index:1;width:100%;min-height:90px;margin:0;padding:6px 1rem 6px 8px;box-sizing:border-box;display:grid;grid-template-columns:auto 1fr;gap:3px 8px;align-content:center;align-items:center;background:transparent;border-bottom:0;border-radius:8px 8px 0 0;font-size:13px;';
																					const seatsDetails = document.querySelector('#asientos-panel .form4-row');
																					if (seatsDetails) {
																						Array.from(seatsDetails.children).forEach(detail => {
																							const copy = detail.cloneNode(true);
																							copy.removeAttribute('id');
																							row1.appendChild(copy);
																						});
																					}
																					detailsWrapper.append(detailsBackground, row1);
																					inner.appendChild(detailsWrapper);
																					
																					// Row 2: Separator
																					const row2 = document.createElement('div');
																					row2.className = 'form5-row row-2';
																					row2.style.cssText = 'width:100%;display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;';
																					row2.innerHTML = '<strong>Datos de la tarjeta</strong>';
																					inner.appendChild(row2);
																					
																					// Row 3: Credit card info
																					const row3 = document.createElement('div');
																					row3.className = 'form5-row row-3';
																					row3.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
																					
																					const applyPaymentInputFormat = (input, field, identityType) => {
																						input.autocomplete = 'off';
																						input.inputMode = field === 'name' ? 'text' : 'numeric';
																						input.addEventListener('input', function () {
																							const digits = input.value.replace(/\D/g, '');
																							if (field === 'card') {
																								input.value = digits.slice(0, 16).replace(/(.{4})/g, '$1-').replace(/-$/, '');
																							} else if (field === 'cvv') {
																								input.value = digits.slice(0, 3);
																							} else if (field === 'expiry') {
																								const date = digits.slice(0, 8);
																								input.value = date.length > 4
																									? `${date.slice(0, 2)}/${date.slice(2, 4)}/${date.slice(4)}`
																									: date.length > 2 ? `${date.slice(0, 2)}/${date.slice(2)}` : date;
																							} else if (field === 'name') {
																								input.value = input.value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]/g, '').slice(0, 80);
																							} else if (field === 'identity') {
																								const identity = digits.slice(0, 9);
																								const formattedIdentity = identityType.value === 'J'
																									? `${identity.slice(0, 8)}${identity.length > 8 ? `-${identity.slice(8)}` : ''}`
																									: identity.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
																								input.value = identity ? `${identityType.value}-${formattedIdentity}` : '';
																							} else if (field === 'phone') {
																								input.value = digits.slice(0, 7);
																							}
																						});
																					};
																					const cardLabels = ['Numero de Tarjeta:', 'CVV:', 'Vence:'];
																					
																					cardLabels.forEach(text => {
																						const label = document.createElement('strong');
																						label.textContent = text;
																					
																						const input = document.createElement('input');
																						input.type = 'text';
																						if (text === 'CVV:') {
																							input.style.width = '60px';
																							input.maxLength = 3;
																							input.placeholder = '000';
																							applyPaymentInputFormat(input, 'cvv');
																						} else if (text === 'Vence:') {
																							input.style.width = '70px';
																							input.maxLength = 10;
																							input.placeholder = 'dd/mm/aaaa';
																							applyPaymentInputFormat(input, 'expiry');
																						} else {
																							input.style.width = '100%';
																							input.maxLength = 19;
																							input.placeholder = '0000-0000-0000-0000';
																							applyPaymentInputFormat(input, 'card');
																						}
																					
																						row3.appendChild(label);
																						row3.appendChild(input);
																					});
																					
																					inner.appendChild(row3);
																					// Row 4: Separator
																					const row4 = document.createElement('div');
																					row4.className = 'form5-row row-4';
																					row4.style.cssText = 'width:100%;display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;';
																					row4.innerHTML = '<strong>Datos personales</strong>';
																					inner.appendChild(row4);
																					
																					// Row 5: Personal info
																					const row5 = document.createElement('div');
																					row5.className = 'form5-row row-5';
																					row5.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
																					
																					const personalLabels = ['Nombre:', 'Cedula:', 'e-mail:', 'tlf:'];
																					
																															personalLabels.forEach(text => {
																																const label = document.createElement('strong');
																																label.textContent = text;
																															
																																const input = document.createElement('input');
																																input.type = 'text';
																					                                            if (text === 'Cedula:') {
																					                                                const identityType = document.createElement('select');
																					                                                identityType.setAttribute('aria-label', 'Tipo de documento');
																					                                                [['V', 'Venezolano'], ['E', 'Extranjero'], ['J', 'RIF de empresa']].forEach(([value, label]) => {
																					                                                    const option = document.createElement('option');
																					                                                    option.value = value;
																					                                                    option.textContent = `${value} - ${label}`;
																					                                                    identityType.appendChild(option);
																					                                                });
																					                                                identityType.style.cssText = 'width:40px;flex:0 0 40px;';
																					                                                input.style.cssText = 'width:50%;min-width:0;';
																					                                                input.maxLength = 13;
																					                                                input.placeholder = '12.422.555';
																					                                                input.setAttribute('aria-label', 'Número de cédula o RIF');
																					                                                const identityField = document.createElement('div');
																					                                                identityField.style.cssText = 'display:flex;align-items:center;gap:4px;min-width:0;';
																					                                                identityField.append(identityType, input);
																					                                                applyPaymentInputFormat(input, 'identity', identityType);
																					                                                identityType.addEventListener('change', () => {
																					                                                    input.placeholder = identityType.value === 'J' ? '12345678-9' : identityType.value === 'E' ? '12.345.678' : '12.422.555';
																					                                                    input.maxLength = identityType.value === 'J' ? 12 : 13;
																					                                                    input.dispatchEvent(new Event('input'));
																					                                                });
																					                                                row5.appendChild(label);
																					                                                row5.appendChild(identityField);
																					                                                return;
																					                                            } else if (text === 'e-mail:') {
																					                                                input.style.width = '137px';
																					                                                input.type = 'email';
																					                                            } else if (text === 'tlf:') {
																					                                                input.style.width = '100px';
																					                                                input.maxLength = 7;
																					                                                input.placeholder = '1234567';
																					                                                const phonePrefix = document.createElement('select');
																					                                                phonePrefix.setAttribute('aria-label', 'Código telefónico');
																					                                                ['0414', '0424', '0416', '0426', '0412'].forEach(code => {
																					                                                    const option = document.createElement('option');
																					                                                    option.value = code;
																					                                                    option.textContent = code;
																					                                                    phonePrefix.appendChild(option);
																					                                                });
																					                                                phonePrefix.style.cssText = 'width:56px;flex:0 0 56px;';
																					                                                input.style.cssText = 'width:42%;min-width:0;';
																					                                                const phoneField = document.createElement('div');
																					                                                phoneField.style.cssText = 'display:flex;align-items:center;gap:4px;min-width:0;';
																					                                                phoneField.append(phonePrefix, input);
																					                                                applyPaymentInputFormat(input, 'phone');
																					                                                row5.appendChild(label);
																					                                                row5.appendChild(phoneField);
																					                                                return;
																					                                            } else {
																					                                                input.style.width = '160px';
																					                                                input.maxLength = 80;
																					                                                input.placeholder = 'Nombre y apellido';
																					                                                applyPaymentInputFormat(input, 'name');
																					                                            }
																															
																																row5.appendChild(label);
																																row5.appendChild(input);
																															});																						inner.appendChild(row5);
																					
																															// Row 6: Separator
																															const row6 = document.createElement('div');
																															row6.className = 'form5-row row-6';
																															row6.style.cssText = 'width:100%;display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;';
																					                                        row6.innerHTML = '<strong>Terminos y condiciones</strong>';
																															inner.appendChild(row6);
																															
																															// Row 7: Flexible area with terms and conditions
																					                                        const row7 = document.createElement('div');
																					                                        row7.className = 'form5-row row-7';
																					                                        row7.style.cssText = 'width:100%;padding:12px;box-sizing:border-box;overflow:auto;background:rgba(0,0,0,0.08);border-radius:0 0 8px 8px;';
																					
																					                                        const termsContainer = document.createElement('div');
																					                                        termsContainer.style.height = '150px';
																					                                        termsContainer.style.display = 'flex';
																					                                        termsContainer.style.flexDirection = 'column';
																					
																					                                        const termsText = document.createElement('div');
																					                                        termsText.style.flex = '1';
																					                                        termsText.style.overflowY = 'auto';
																					                                        termsText.style.border = '1px solid #ccc';
																					                                        termsText.style.padding = '8px';
																					                                        termsText.style.backgroundColor = '#fff';
																					                                        termsText.innerHTML = `
																					                                            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
																					                                            <p>Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem.</p>
																					                                            <p>Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur? Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?</p>
																					                                            <p>At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi, id est laborum et dolorum fuga. Et harum quidem rerum facilis est et expedita distinctio. Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus, omnis voluptas assumenda est, omnis dolor repellendus. Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates repudiandae sint et molestiae non recusandae. Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat.</p>
																					                                        `;
																					
																					                                        const buttonContainer = document.createElement('div');
																					                                        buttonContainer.style.textAlign = 'center';
																					                                        buttonContainer.style.paddingTop = '12px';
																					
																					                                        const acceptButton = document.createElement('button');
																					                                        acceptButton.textContent = 'Aceptar';
																					                                        acceptButton.disabled = true;
																					
																					                                        buttonContainer.appendChild(acceptButton);
																					                                        termsContainer.appendChild(termsText);
																					                                        termsContainer.appendChild(buttonContainer);
																					                                        row7.appendChild(termsContainer);
																					
																					                                        termsText.addEventListener('scroll', () => {
																					                                            if (termsText.scrollTop + termsText.clientHeight >= termsText.scrollHeight - 5) { // A small tolerance
																					                                                acceptButton.disabled = false;
																					                                            } else {
																					                                                acceptButton.disabled = true;
																					                                            }
																					                                        });

																					                                        // Mover la lógica del botón 'Continuar' al botón 'Aceptar'
																					                                        acceptButton.addEventListener('click', function(e) {
																					                                            e.preventDefault();
																					                                            // La función que abre form_6 ahora es llamada desde aquí.
																					                                            // Esta función está definida más abajo, dentro del event listener del botón 'continuarBtn' original.
																					                                            // Para mantener la modularidad, la invoco directamente.
																					                                            const f5ContBtn = document.getElementById('form5-contBtn');
																					                                            if (f5ContBtn) f5ContBtn.click();
																					                                        });

																					
																					                                        inner.appendChild(row7);																						// hide header buttons from form_4 while f5 is open
																					try {
																						const hdrBack = document.getElementById('backBtn');
																						const hdrCont = document.getElementById('continuarBtn');
																						if (hdrBack) {
																							hdrBack._prevDisplay = hdrBack.style.display;
																							hdrBack.style.display = 'none';
																							try { setHidden(hdrBack, true); } catch (e) {}
																						}
																						if (hdrCont) {
																							hdrCont._prevDisplay = hdrCont.style.display;
																							hdrCont.style.display = 'none';
																							try { setHidden(hdrCont, true); } catch (e) {}
																						}
																					} catch (e) { /* ignore */ }

																					// create header buttons for form_5 (Atras left, Continuar right)
																					const headerEl = document.querySelector('header');
																					let form5BackHdr = headerEl && document.getElementById('form5-backBtn');
																					if (!form5BackHdr && headerEl) {
																						form5BackHdr = document.createElement('button');
																						form5BackHdr.id = 'form5-backBtn';
																						form5BackHdr.type = 'button';
																						form5BackHdr.textContent = 'Atras';
																						headerEl.appendChild(form5BackHdr);
																						form5BackHdr.style.display = 'block';
																						try { setHidden(form5BackHdr, false); } catch (e) {}
																					}
																					let form5ContHdr = headerEl && document.getElementById('form5-contBtn');
																					if (!form5ContHdr && headerEl) {
																						form5ContHdr = document.createElement('button');
																						form5ContHdr.id = 'form5-contBtn';
																						form5ContHdr.type = 'button';
																						form5ContHdr.textContent = 'Continuar';
																						headerEl.appendChild(form5ContHdr);
																						form5ContHdr.style.display = 'block';
																						try { setHidden(form5ContHdr, false); } catch (e) {}
																					}
																					// Ocultar el botón Continuar del header para form_5
																					if (form5ContHdr) form5ContHdr.style.display = 'none';

																					f5.appendChild(inner);
																					// insert after form4 so it overlays
																					form4.parentNode.insertBefore(f5, form4.nextSibling);
																					// force reflow then animate in using the same .in handling used for form_4
																					void f5.offsetWidth;
																					f5.classList.add('in');

																					// focus management: give focus to the form_5 header back button
																					try { const bf = document.getElementById('form5-backBtn'); if (bf && typeof bf.focus === 'function') bf.focus(); } catch (e) {}

																					// wire the independent buttons inside form_5
																					try {
																						// header-placed buttons for form_5
																						const f5BackBtn = document.getElementById('form5-backBtn');
																						const f5ContBtn = document.getElementById('form5-contBtn');
																						function closeForm5() {
																							if (!f5) return;
																							bookingStep = 'seats';
																							f5.classList.remove('in');
																							setTimeout(() => { try { f5.parentNode && f5.parentNode.removeChild(f5); } catch (e) {} }, 320);
																							// restore header buttons for form_4
																							try {
																								const hdrBack = document.getElementById('backBtn');
																								const hdrCont = document.getElementById('continuarBtn');
																								if (hdrBack) {
																									hdrBack.style.display = 'none';
																									try { setHidden(hdrBack, true); } catch (e) {}
																								}
																								if (hdrCont) {
																									hdrCont.style.display = 'none';
																									try { setHidden(hdrCont, true); } catch (e) {}
																								}
																								if (document.getElementById('asientos-panel')) {
																									['asientos-backBtn', 'asientos-contBtn'].forEach(id => {
																										const button = document.getElementById(id);
																										if (button) { button.style.display = 'block'; button.disabled = false; button.removeAttribute('aria-hidden'); try { setHidden(button, false); } catch (e) {} }
																									});
																								}
																								// remove form_5 header buttons if present
																								try {
																									const f5b = document.getElementById('form5-backBtn');
																									if (f5b && f5b.parentNode) f5b.parentNode.removeChild(f5b);
																									const f5c = document.getElementById('form5-contBtn');
																									if (f5c && f5c.parentNode) f5c.parentNode.removeChild(f5c);
																								} catch (e) { /* ignore */ }
																							} catch (e) { /* ignore */ }

																							// Restore header to 'Boletos' for form_4
																							try {
																								const headerH1 = document.querySelector('header h1');
																								if (headerH1) {
																									const strong = headerH1.querySelector('strong');
																									const title = document.getElementById('asientos-panel') ? 'Asientos' : 'Boletos';
																									if (strong) strong.textContent = title; else headerH1.textContent = title;
																								}
																							} catch (e) { /* ignore */ }
																						}
																						if (f5BackBtn) {
																							f5BackBtn.addEventListener('click', function (e) {
																								e && e.preventDefault && e.preventDefault();
																								closeForm5();
																							});
																						}
																						if (f5ContBtn) {
																							// La lógica para abrir form_6 se mantiene aquí, pero será invocada por el botón 'Aceptar'
																							const openForm6 = function (e) {
																								e && e.preventDefault && e.preventDefault();
																								// Open form_6 as an independent panel that slides in from the right
																								if (document.getElementById('form_6')) return;
																								// ... (toda la lógica de creación de form_6)
																							};

																							// Esta es la función que será llamada por el botón Aceptar.
																							// Se mantiene la lógica original de creación de form_6.
																							// El botón f5ContBtn ya no es visible, pero su listener se usa programáticamente.
																							if (!f5ContBtn._bound) {
																								f5ContBtn.addEventListener('click', openForm6);
																								f5ContBtn._bound = true;
																							f5ContBtn.addEventListener('click', function (e) {
																								e && e.preventDefault && e.preventDefault();
																								// Open form_6 as an independent panel that slides in from the right
																								if (document.getElementById('form_6')) return;
																								const form6 = document.createElement('div');
																								form6.id = 'form_6';
																								form6.className = 'clone-detail-panel';
																								form6.style.zIndex = 110;
																								form6.style.width = '100%'; // above form_5

																								// Create a temporary loading overlay
																								const loadingOverlay = document.createElement('div');
																								loadingOverlay.id = 'payment-loading-overlay';
																								loadingOverlay.style.cssText = `
																									position: fixed; top: 0; left: 0; width: 100%; height: 100%;
																									background-color: rgba(0, 0, 0, 0.8); cursor: pointer;
																									z-index: 199; display: flex; justify-content: center; align-items: center;
																								`;
																								loadingOverlay.addEventListener('click', function (event) {
																									event.preventDefault();
																									event.stopPropagation();
																									loadingOverlay.dataset.dismissed = 'true';
																									if (loadingOverlay.parentNode) loadingOverlay.parentNode.removeChild(loadingOverlay);
																								});
																								const spinner = document.createElement('i');
																								spinner.className = 'fa fa-spinner fa-spin';
																								spinner.style.color = 'white';
																								spinner.style.fontSize = '4rem';
																								spinner.setAttribute('aria-hidden', 'true');
																								loadingOverlay.appendChild(spinner);
																								document.body.appendChild(loadingOverlay);

																								// After 2 seconds, remove loading and show success message
																								setTimeout(() => {
																									if (loadingOverlay.parentNode) {
																										loadingOverlay.parentNode.removeChild(loadingOverlay);
																									}
																									recordCompletedPurchase();
																									if (!document.getElementById('form_6') || loadingOverlay.dataset.dismissed === 'true') return;
																									// Now show the success overlay
																									const successOverlay = document.getElementById('success-overlay');
																									if (successOverlay) {
																										successOverlay.style.display = 'flex';
																									}
																								}, 2000);
																								// create content container for form_6 (simple placeholder grid)
																								const f6inner = document.createElement('div');
																								f6inner.className = 'form6-content';

																								// Crear el overlay de éxito de la transacción
																								const successOverlay = document.createElement('div');
																								successOverlay.id = 'success-overlay';
																								successOverlay.style.cssText = `
																									position: fixed;
																									top: 0;
																									left: 0;
																									width: 100%;
																									height: 100%;
																									background-color: rgba(0, 0, 0, 0.8);
																									z-index: 200;
																									display: none; /* Initially hidden */
																									justify-content: center;
																									align-items: center;
																									cursor: pointer;
																								`;

																								const successBox = document.createElement('div');
																								successBox.style.cssText = `
																									background-color: black;
																									width: 220px;
																									color: white;
																									padding: 20px 40px;
																									border-radius: 8px;
																									font-size: 1.5rem;
																									text-align: center;
																								`;
																								successBox.innerHTML = '<strong>¡Transacción Exitosa!</strong>';

																								successOverlay.appendChild(successBox);

																								successOverlay.addEventListener('click', (event) => {
																									event.preventDefault();
																									event.stopPropagation();
																									if (successOverlay.parentNode) {
																										successOverlay.parentNode.removeChild(successOverlay);
																									}
																								});

																								// 7 rows: 1=60px, 2=28px (separator style), 3=60px, 4=28px, 5=flex, 6=28px, 7=flex (duplicate of row5)
																								// ensure border-radius matches form_5
																								f6inner.style.cssText = 'width:100%;height:100%;box-sizing:border-box;background:rgba(255,255,255,0.98);padding:0;margin:0;display:grid;grid-template-rows:28px 140px 28px 95px 28px 1fr;border-radius:0px 0px 0 0;';
																								const f6r1 = document.createElement('div'); f6r1.innerHTML = '<strong>Datos de la compra</strong>'; f6r1.style.cssText='display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
																								const f6r2 = document.createElement('div');
																								f6r2.style.cssText = 'width:100%;min-height:140px;padding:6px 1rem;box-sizing:border-box;display:grid;grid-template-columns:auto 1fr;gap:3px 8px;align-content:center;align-items:center;background:rgba(0,0,0,0.08);font-size:13px;';
																								const seatsDetails = document.querySelector('#asientos-panel .form4-row');
																								if (seatsDetails) {
																									Array.from(seatsDetails.children).forEach(detail => {
																										const copy = detail.cloneNode(true);
																										copy.removeAttribute('id');
																										f6r2.appendChild(copy);
																									});
																								}
																								appendPurchaseNumber(f6r2);
																								const f6r3 = document.createElement('div');
																								f6r3.innerHTML = '<strong>Datos de la tarjeta</strong>';
																								f6r3.style.cssText = 'display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
																								const f6r4 = document.createElement('div');
																								f6r4.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items:center;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
																								['Numero de Tarjeta:', 'CVV:', 'Vence:'].forEach(text => {
																									const label = document.createElement('strong');
																									label.textContent = text;
																									const input = document.createElement('input');
																									input.type = 'text';
																									input.disabled = true; // Deshabilitar el input
																									if (text === 'CVV:') input.style.width = '60px';
																									else if (text === 'Vence:') input.style.width = '70px';
																									else input.style.width = '100%';
																									f6r4.appendChild(label);
																									f6r4.appendChild(input);
																								});
																								const f6r5 = document.createElement('div');
																								f6r5.innerHTML = '<strong>Datos personales</strong>';
																								f6r5.style.cssText = 'display:flex;align-items:center;padding:0 12px;box-sizing:border-box;background:#27aae1;color:#fff;height:28px;justify-content:flex-start;';
																								const f6r6 = document.createElement('div');
																								f6r6.style.cssText = 'width:100%;box-sizing:border-box;display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-content:start;background:rgba(0,0,0,0.08);padding:12px;font-size: 14px;';
																								['Nombre:', 'Cedula:', 'e-mail:', 'tlf.:'].forEach(text => {
																									const label = document.createElement('strong');
																									label.textContent = text;
																									const input = document.createElement('input');
																									input.type = 'text';
																									input.disabled = true; // Deshabilitar el input
																									if (text === 'Cedula:') input.style.width = '80px';
																									else if (text === 'e-mail:') input.style.width = '120px';
																									else if (text === 'tlf.:') input.style.width = '100px';
																									else input.style.width = '100%';
																									const sourceValue = f5.querySelectorAll('.form5-row.row-5 input')[Array.from(f6r6.querySelectorAll('input')).length];
																									if (sourceValue) {
																										const phonePrefix = text === 'tlf.:' && sourceValue.parentElement.querySelector('select');
																										input.value = phonePrefix ? `${phonePrefix.value}-${sourceValue.value}` : sourceValue.value;
																									}
																									f6r6.appendChild(label);
																									f6r6.appendChild(input);
																								});
																								f6r4.querySelectorAll('input').forEach((input, index) => {
																									const sourceInput = f5.querySelectorAll('.form5-row.row-3 input')[index];
																									if (sourceInput) input.value = sourceInput.value;
																								});
																								f6inner.appendChild(f6r1); f6inner.appendChild(f6r2); f6inner.appendChild(f6r3); f6inner.appendChild(f6r4); f6inner.appendChild(f6r5); f6inner.appendChild(f6r6);
																								form6.appendChild(f6inner);
																								// insert after form5 so it overlays
																								f5.parentNode.insertBefore(form6, f5.nextSibling);

																								// Añadir el overlay al body para que cubra toda la pantalla
																								document.body.appendChild(successOverlay);

																								// hide form5 header buttons while form6 is active
																								try {
																									const f5b = document.getElementById('form5-backBtn');
																									const f5c = document.getElementById('form5-contBtn');
																									if (f5b) { f5b._prevDisplay = f5b.style.display; f5b.style.display='none'; try{ setHidden(f5b,true);}catch(e){} }
																									if (f5c) { f5c._prevDisplay = f5c.style.display; f5c.style.display='none'; try{ setHidden(f5c,true);}catch(e){} }
																								} catch(e){}
																								// create header buttons for form_6
																								const headerEl = document.querySelector('header');
																								let f6cont = headerEl && document.getElementById('form6-contBtn');
																								if (!f6cont && headerEl) { f6cont = document.createElement('button'); f6cont.id='form6-contBtn'; f6cont.type='button'; f6cont.textContent='Listo'; headerEl.appendChild(f6cont); f6cont.style.display='block'; try{ setHidden(f6cont,false);}catch(e){} }
																								// animate in
																								void form6.offsetWidth; form6.classList.add('in');
																								try { updateHeaderTitle(); } catch (e) { /* ignore */ }
																								// focus
																								try { if (f6cont && typeof f6cont.focus==='function') f6cont.focus(); } catch(e){}
																								// wire f6 handlers via centralized helper
																								try { ensureForm6Handlers(); } catch (e) {}
																							});
																						}
																						}
																					} catch (e) { /* ignore wiring errors */ }

																					// provide a way to close form_5 with Escape or a click on the header back button if desired
																					f5.addEventListener('keydown', function (e) {
																						if (e.key === 'Escape') {
																							f5.classList.remove('in');
																							setTimeout(() => { try { f5.parentNode && f5.parentNode.removeChild(f5); } catch (e) {} }, 300);
																						}
																					});

																					// Cambiar el título del header a "Pago"
																					try {
																						const headerH1 = document.querySelector('header h1');
																						if (headerH1) {
																							const strong = headerH1.querySelector('strong');
																							if (strong) strong.textContent = 'Pago'; else headerH1.textContent = 'Pago';
																						}
																					} catch (e) { /* ignore */ }

																					// Animar la entrada de form_5
																					f5.classList.add('in');

																				});
																			}
																		}
																	} catch (e) { /* ignore header continue button errors */ }
																	// set header to 'Boletos' when form_4 appears
																	try {
																		const headerH1 = document.querySelector('header h1');
																		if (headerH1) {
																			const strong = headerH1.querySelector('strong');
																			if (strong) strong.textContent = 'Boletos'; else headerH1.textContent = 'Boletos';
																		}
																	} catch (e) { /* ignore */ }
																	setTimeout(() => { form4.classList.add('in'); }, 20);
																	// Keep form3 visible underneath form4 but make it inert
																	// so it doesn't accept pointer events or focus. This
																	// prevents form_2 from flashing when form4 animates out.
																	try {
																		// Keep form3 visible but not interactive
																		setHidden(form3, true); 
																		form3.style.pointerEvents = 'none';
																	} catch (e) { /* ignore */ }
									
																	// Use the page header's back button (id=backBtn) as the 'Atras' control for form_4.
																	try {
																		const originalBack = document.getElementById('backBtn');
																		if (originalBack) {
																			// save previous state to restore later
																			originalBack._savedDisplay = originalBack.style.display;
																			originalBack._savedText = originalBack.textContent;
									
																			// Temporarily remove the form_3 back handler
																			if (originalBack._form3Click) {
																				originalBack.removeEventListener('click', originalBack._form3Click);
																			}
									
																			// create a temporary handler to close form_4
																			originalBack._form4Click = function (ev) {
																				if (ev && ev.preventDefault) ev.preventDefault();
																				if (ev && ev.stopPropagation) ev.stopPropagation();
									
																				// animate out form4 then restore form3 and header
																				form4.classList.remove('in');
																				setTimeout(() => {
																					try {
																						if (form3) {
																							setHidden(form3, false);
																							form3.style.pointerEvents = '';
																						}
																						// restore header to the detail (Pelicula)
																						const headerH1 = document.querySelector('header h1');
																						if (headerH1) {
																							const strong = headerH1.querySelector('strong');
																							if (strong) strong.textContent = 'Pelicula'; else headerH1.textContent = 'Pelicula';
																						}
																					} catch (err) { /* ignore visual restore errors */ }
									
																					// remove form4 from DOM now that its animation finished
																					if (form4.parentNode) form4.parentNode.removeChild(form4);
									
																					// also remove the 'Continuar' button and any form_5 overlay if present
																					try {
																						const cont = document.getElementById('continuarBtn');
																						if (cont && cont.parentNode) cont.parentNode.removeChild(cont);
																						['form_5', 'form_6'].forEach(id => {
																							const f = document.getElementById(id);
																							if (f && f.parentNode) f.parentNode.removeChild(f);
																						});
																						['form5-backBtn', 'form5-contBtn', 'form6-backBtn', 'form6-contBtn'].forEach(id => {
																							const b = document.getElementById(id);
																							if (b && b.parentNode) b.parentNode.removeChild(b);
																						});
																					} catch (e) { /* ignore */ }
									
																					// restore original back button behavior and text
																					originalBack.removeEventListener('click', originalBack._form4Click);
																					if (originalBack._form3Click) {
																						originalBack.addEventListener('click', originalBack._form3Click);
																					}
																					originalBack.textContent = 'Atras';
																					originalBack.style.display = 'block';
																				}, 350);
																			};
																			// attach temporary handler and show the button in header on the left
																			originalBack.addEventListener('click', originalBack._form4Click);
																			originalBack.style.display = 'block';
																			setHidden(originalBack, false);
																			originalBack.textContent = 'Atras';
																		}
																	} catch (e) { /* ignore header/back button errors */ }
																}
															} catch (err) { /* ignore */ }
														}, 1500);
													} catch (err) { /* ignore */ }
												}, 0);
											} catch (err) { /* ignore */ }
										}
										btnRef.addEventListener('purchaseConfirmed', startProcessing);
									})(btn);
									rowDiv.appendChild(btn);
								}
								leftBtnGrid.appendChild(rowDiv);
							}
							leftCell.appendChild(leftBtnGrid);
							// No adjacent static text: button labels must be provided from HTML via `data-btns` or `.btn-source`.
							// We intentionally do not append any "Left N" text or editable caption here.

							// RIGHT column cell with the format icon only.
							const rightCell = document.createElement('div');
							rightCell.className = 'cdb-grid-cell cdb-grid-right';

							const imgDiv = document.createElement('div');
							imgDiv.className = 'cdb-grid-img';
							imgDiv.dataset.format = format.label;
							const formatImage = document.createElement('img');
							formatImage.src = format.src;
							formatImage.alt = format.label;
							formatImage.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;';
							imgDiv.appendChild(formatImage);
							rightCell.appendChild(imgDiv);

							grid.appendChild(leftCell); // This will be the first cell in the implicit row
							grid.appendChild(rightCell);
							// Separate formats with a thin line and start each new cinema with its name.
							if (rowIndex < numRowsToCreate - 1) {
								const nextCinemaIndex = formatRows[rowIndex + 1].cinemaIndex;
								const startsNextCinema = nextCinemaIndex !== cinemaIndex;
								const sep = document.createElement('div');
								if (startsNextCinema) {
									sep.className = 'cdb-grid-cinema-sep';
									sep.style.cssText = 'grid-column:1 / -1;background-color:#005a96;color:#fff;display:flex;align-items:center;justify-content:flex-start;box-sizing:border-box;min-height:28px;height:auto;padding:4px 12px;line-height:1.25;white-space:normal;';
									const sepStrong = document.createElement('strong');
									sepStrong.textContent = cinemaLocations[nextCinemaIndex];
									sep.appendChild(sepStrong);
								} else {
									sep.className = 'cdb-grid-sep';
								}
								grid.appendChild(sep);
							}
						}
						row2.appendChild(grid);

						bottom.appendChild(row1);

						// Update the top row text with the first selected location
						try {
							const topRowStrong = grid.querySelector('.cdb-grid-toprow strong');
							if (topRowStrong) {
								topRowStrong.textContent = selectedLocations[0] || 'Cine';
							}
						} catch(e) { /* ignore */ }
						bottom.appendChild(row2);

						// insert the rows container into the detail panel
						detail.appendChild(bottom);

							// insert detail after the clone in DOM (so it's on top)
							// place it as a sibling so it overlays without moving the original scroll container
							clone.parentNode && clone.parentNode.insertBefore(detail, clone.nextSibling);
							fitCinemaHeader(grid.querySelector('.cdb-grid-toprow'), 0);
							const cinemaSeparators = Array.from(grid.querySelectorAll('.cdb-grid-cinema-sep'));
							let cinemaSeparatorIndex = 0;
							formatRows.forEach((row, rowIndex) => {
								if (rowIndex < formatRows.length - 1 &&
									row.cinemaIndex !== formatRows[rowIndex + 1].cinemaIndex) {
									fitCinemaHeader(cinemaSeparators[cinemaSeparatorIndex], 2 + rowIndex * 2);
									cinemaSeparatorIndex++;
								}
							});

							// When form_3 (detail) appears, update the header to show the movie title
							try {
								const headerH1 = document.querySelector('header h1');
								if (headerH1) {
									const strong = headerH1.querySelector('strong');
									if (strong) strong.textContent = 'Pelicula'; else headerH1.textContent = 'Pelicula';
								}
							} catch (e) { /* ignore header update errors */ }

							// Hide the original back button while form_3 is visible (it should only appear on form_2)
							try {
								const originalBack = document.getElementById('backBtn');
								if (originalBack) {
									// hide visually and from AT
									originalBack.style.display = 'none';
									setHidden(originalBack, true);
								}
							} catch (err) { /* ignore */ }

							// force reflow then animate detail in
							void detail.offsetWidth;
							detail.classList.add('in');

							// Use the page header's back button (id=backBtn) as the 'Atras' control for form_3.
							try {
								const headerBackBtn = document.getElementById('backBtn');
								if (headerBackBtn) {
									// Save previous state to restore later
									headerBackBtn._savedDisplay_f3 = headerBackBtn.style.display;
									headerBackBtn._savedText_f3 = headerBackBtn.textContent;
									// Remove the global back handler while form_3 is active
									try { headerBackBtn.removeEventListener('click', handleBackAction); } catch (e) {}
									
									// Create a temporary handler to close form_3
									const removeDetail = (e) => {
										if (e) {
											e.preventDefault();
											e.stopPropagation();
										}
										detail.classList.remove('in');
										setTimeout(() => {
											try { detail.parentNode && detail.parentNode.removeChild(detail); } catch (e) {}
											const form2 = document.getElementById('form_2');
											if(form2) setHidden(form2, false);
											// Restore header to the summary view (Cartelera)
											try {
												const headerH1 = document.querySelector('header h1');
												if (headerH1) {
													const strong = headerH1.querySelector('strong');
													if (strong) strong.textContent = 'Cartelera'; else headerH1.textContent = 'Cartelera';
												}
											} catch (e) { /* ignore */ }

											// Restore original back button behavior and text
											headerBackBtn.removeEventListener('click', removeDetail);
											headerBackBtn.addEventListener('click', handleBackAction);
											headerBackBtn.style.display = 'inline-block';
											setHidden(headerBackBtn, false);
										}, 340);
									};
									headerBackBtn._form3Click = removeDetail; // Save the handler
									headerBackBtn.addEventListener('click', removeDetail);
									headerBackBtn.style.display = 'block';
									setHidden(headerBackBtn, false);
									headerBackBtn.textContent = 'Atras';
										}
							} catch (e) {
								console.error("Error setting up form_3 back button:", e);
							}

							// perform the original click action after creating the panel
							if (forId) {
								const target = document.getElementById(forId);
								if (target && typeof target.click === 'function') {
									target.click();
								} else {
									lbl.click();
								}
							} else {
								lbl.click();
							}
						} finally {
							// cleanup small delay after original action
							setTimeout(() => {
								clone.classList.remove('clone-rows-hidden');
								clone._animatingCloneRows = false;
							}, 20);
						}
					};

					// start the detail panel a bit earlier so it overlaps the clone-row slide
					// smaller buffer than the full clone-row animation to make form_3 appear sooner
					setTimeout(doAfterAnimation, 220);
				});

				// Make existing clone-row elements show pointer and be keyboard navigable
				Array.from(clone.querySelectorAll('.clone-row')).forEach(r => {
					r.style.cursor = 'pointer';
					if (!r.hasAttribute('tabindex')) r.setAttribute('tabindex', '0');
					r.setAttribute('role', 'button');
				});

				// Keyboard support for clone-row: Enter/Space triggers the associated label
				clone.addEventListener('keydown', function (ev) {
					const row = ev.target.closest && ev.target.closest('.clone-row');
					if (!row) return;
					if (ev.key === 'Enter' || ev.key === ' ') {
						ev.preventDefault();
						const lbl = row.closest('label');
						if (lbl) lbl.click();
					}
				});
			} catch (setupErr) {
				console.debug('[clone customization] failed to setup clickable .clone-row', setupErr);
			}
			// Remove any back button that may have been cloned inside the cloned form
			const clonedBackButtons = clone.querySelectorAll('[id^="backBtn"]');
			clonedBackButtons.forEach(b => {
				try { b.parentNode && b.parentNode.removeChild(b); } catch (e) {}
			});
			// Ensure the original singleton back button exists and is enabled.
			let originalBack = document.getElementById('backBtn');
			if (!originalBack) {
				const header = document.querySelector('.device header');
				if (header) {
					originalBack = document.createElement('button');
					originalBack.id = 'backBtn';
					originalBack.type = 'button';
					originalBack.textContent = 'Atras';
					header.appendChild(originalBack);
				}
			}
			if (originalBack) {
				originalBack.dataset.role = 'back';
				setHidden(originalBack, false);
				originalBack.style.display = 'inline-block';
				originalBack.disabled = false;
				// ensure handler attached (idempotent)
				try {
					originalBack.removeEventListener('click', handleBackAction);
					originalBack.addEventListener('click', handleBackAction);
					console.debug('[readyBtn] ensured original backBtn has handler and is enabled');
				} catch (err) { console.debug('[readyBtn] error attaching handler to original backBtn', err); }
			}
			// move focus out of the original form if focus is inside it, to avoid aria-hidden on focused
			moveFocusIfInside(originalForm, 'backBtn');
			setHidden(originalForm, true);
			originalForm.style.display = 'none';
		}

		// Collapse and clear the original form as before
		document.querySelectorAll('.type-panel.open').forEach(p => p.classList.remove('open'));
		document.querySelectorAll('.city-labels label.expanded').forEach(l => l.classList.remove('expanded'));
		radios.forEach(r => r.checked = false);
		document.querySelectorAll('.type-panel .row.checked').forEach(r => {
			r.classList.remove('checked');
			r.setAttribute('aria-checked', 'false');
		});
		if (originalForm) {
			// ensure no focused element remains inside panels to be removed
			moveFocusIfInside(originalForm, 'backBtn');
			originalForm.querySelectorAll('.type-panel').forEach(p => p.parentNode && p.parentNode.removeChild(p));
		}
		const labelsEl = document.querySelector('.city-labels');
		if (labelsEl) {
			labelsEl.style.animation = 'none';
			void labelsEl.offsetWidth;
			setTimeout(() => { labelsEl.style.animation = ''; }, 20);
		}
		updateReadyButton();
		const back = document.getElementById('backBtn');
		if (back) {
			// move focus away from readyBtn before hiding it
			moveFocusIfInside(document.getElementById('readyBtn'), 'backBtn');
			readyBtn.style.display = 'none';
			setHidden(readyBtn, true);
			// ensure back is un-hidden (remove inert) and visible
			setHidden(back, false);
			back.style.display = 'inline-block';
		}

		// Update header text to indicate summary view (Cartelera) but preserve inner <strong>
		try {
			const headerH1 = document.querySelector('header h1');
			if (headerH1) {
				const strong = headerH1.querySelector('strong');
				if (strong) strong.textContent = 'Cartelera';
				else headerH1.textContent = 'Cartelera';
			}
		} catch (err) { /* ignore */ }
	});
}

// Atras button restores panels and swaps buttons back - robust handler
const backBtn = document.getElementById('backBtn');

function handleBackAction(e) {
	if (e && e.preventDefault) e.preventDefault();
	const registrationView = document.getElementById('account-register-view');
	if (registrationView && !registrationView.hidden) {
		hideReadyButton();
		registrationView.hidden = true;
		const loginView = registrationView.parentElement.querySelector('.grid');
		if (loginView) loginView.hidden = false;
		const status = registrationView.querySelector('.register-status');
		if (status) status.textContent = '';
		const accountBackButton = document.getElementById('backBtn');
		if (accountBackButton) {
			accountBackButton.style.display = 'none';
			setHidden(accountBackButton, true);
		}
		const heading = document.querySelector('header h1 strong');
		if (heading) heading.textContent = 'Cuenta';
		registrationView.parentElement.querySelector('a')?.focus();
		return;
	}
		hideCinesView();
	console.debug('[handleBackAction] invoked');
	const labelsEl = document.querySelector('.city-labels');
	if (!labelsEl) {
		console.debug('[handleBackAction] no .city-labels found, aborting');
		return;
	}

	// If an independent summary form was created, remove it first
	if (savedSummaryForm) {
		console.debug('[handleBackAction] found savedSummaryForm, removing clone');
		const originalForm = document.querySelector('form');
		// move focus out of the cloned form before removing
		moveFocusIfInside(savedSummaryForm, 'readyBtn');
		savedSummaryForm.parentNode && savedSummaryForm.parentNode.removeChild(savedSummaryForm);
			savedSummaryForm = null;

			// hide footer icons when the cloned summary form is removed
			try {
				const deviceEl = document.querySelector('.device');
				if (deviceEl) deviceEl.classList.remove('show-footer-icons');
			} catch (err) { /* ignore */ }
		if (originalForm) {
			// move focus into original form's header/button area
			moveFocusIfInside(originalForm, 'readyBtn');
			// ensure original form is un-hidden/inert removed so interactions work
			setHidden(originalForm, false);
			originalForm.style.display = '';
		}
	} else {
		console.debug('[handleBackAction] no savedSummaryForm present');
	}

	// Restore panels if missing
	const anyPanelAfterRemoval = !!document.querySelector('.type-panel');
	console.debug('[handleBackAction] anyPanelAfterRemoval =', anyPanelAfterRemoval);
	if (!anyPanelAfterRemoval && savedPanelTemplate) {
		console.debug('[handleBackAction] restoring panels from savedPanelTemplate');
		const labelsNow = Array.from(document.querySelectorAll('.city-labels label'));
		labelsNow.forEach(l => {
			const panelClone = savedPanelTemplate.cloneNode(true);
			panelClone.classList.remove('doppio-panel');
			panelClone.classList.add('type-panel');
			// make restored panels available (not hidden) so labels can open them
			setHidden(panelClone, false);
					l.parentNode.insertBefore(panelClone, l.nextSibling);

			panelClone.innerHTML = '';
			(stateData[l.getAttribute('for')] || []).forEach(locationText => {
				const row = document.createElement('div');
				row.className = 'row';
				row.tabIndex = 0;
				row.textContent = locationText;
				panelClone.appendChild(row);
			});

					console.debug('[restored panel] for=', l.getAttribute('for'), 'class=', panelClone.className, 'aria-hidden=', panelClone.getAttribute('aria-hidden'), 'inert=', panelClone.inert);

			const forKey = l.getAttribute('for');
			const savedRows = window._savedRowSelections && window._savedRowSelections[forKey];
			if (savedRows) {
				const rows = Array.from(panelClone.querySelectorAll('.row'));
				rows.forEach((row, idx) => {
					if (savedRows[idx]) {
						row.classList.add('checked');
						row.setAttribute('aria-checked', 'true');
					} else {
						row.classList.remove('checked');
						row.setAttribute('aria-checked', 'false');
					}
				});
			}
		});

		// initialize rows for accessibility
		const newRows = Array.from(document.querySelectorAll('.type-panel .row'));
		newRows.forEach(r => {
			if (!r.hasAttribute('tabindex')) r.setAttribute('tabindex', '0');
			r.setAttribute('aria-checked', r.classList.contains('checked') ? 'true' : 'false');
			r.setAttribute('role', 'checkbox');
		});

		// re-bind labels
		const labelsCurrent = Array.from(document.querySelectorAll('.city-labels label'));
		labelsCurrent.forEach(label => {
			if (label._cityClickHandler) label.removeEventListener('click', label._cityClickHandler);
			const handler = function (ev) {
				ev.preventDefault();
				const forId = label.getAttribute('for');
				const radio = document.getElementById(forId);
				const panel = label.nextElementSibling && label.nextElementSibling.classList.contains('type-panel') ? label.nextElementSibling : null;
				if (!radio) return;
				const wasChecked = radio.checked;
				const formEl = label.closest('form');
				if (wasChecked) {
					radio.checked = false;
					label.classList.remove('expanded');
					if (panel) panel.classList.remove('open');
				} else {
					radios.forEach(r => r.checked = false);
					document.querySelectorAll('.city-labels label.expanded').forEach(l => l.classList.remove('expanded'));
					document.querySelectorAll('.type-panel.open').forEach(p => p.classList.remove('open'));
					radio.checked = true;
					label.classList.add('expanded');
					if (panel) {
						// make panel available to AT and allow focus inside
						setHidden(panel, false);
						panel.classList.add('open');
					}
					if (panel && formEl) setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
				}
				radio.dispatchEvent(new Event('change', { bubbles: true }));
			};
			label.addEventListener('click', handler);
			label._cityClickHandler = handler;
			label.setAttribute('tabindex', '0');
			label.setAttribute('role', 'button');
		});
	} else {
		console.debug('[handleBackAction] panels already present or no template available');
	}

	// swap buttons back
	const ready = document.getElementById('readyBtn');
	if (ready) {
		ready.style.display = 'inline-block';
		setHidden(ready, false);
		updateReadyButton();
	}
	// hide all back buttons (original + clones) to ensure none remain interactive
	const allBackButtons = Array.from(document.querySelectorAll('button[data-role="back"]'));
	allBackButtons.forEach(b => {
		moveFocusIfInside(b, 'readyBtn');
		b.style.display = 'none';
		setHidden(b, true);
	});

	// Restore header text back to initial state (Ciudad) but preserve inner <strong>
	try {
		const headerH1 = document.querySelector('header h1');
		if (headerH1) {
			const strong = headerH1.querySelector('strong');
			if (strong) strong.textContent = 'Ciudad';
			else headerH1.textContent = 'Ciudad';
		}
	} catch (err) { /* ignore */ }
}

if (backBtn) {
	backBtn.addEventListener('click', handleBackAction);
	console.debug('[init] backBtn listener attached, id=', backBtn.id);
}

// Delegated listener: handle clicks on cloned back button (e.g., 'backBtn-clone')
// Delegation: listen for clicks on any button marked as back (original or clone)
document.addEventListener('click', function (e) {
	const btn = e.target.closest && e.target.closest('button');
	if (!btn) return;
	if (btn.dataset && btn.dataset.role === 'back' && btn.id !== 'backBtn') {
		console.debug('[delegated click] back button clicked via data-role, id=', btn.id, 'btn=', btn);
		handleBackAction(e);
	}
});

	// Keep label classes in sync when radios change by keyboard or scripts
	radios.forEach(r => {
		r.addEventListener('change', () => {
			labels.forEach(l => {
				const fid = l.getAttribute('for');
				const ri = document.getElementById(fid);
				const panel = l.nextElementSibling && l.nextElementSibling.classList.contains('type-panel') ? l.nextElementSibling : null;
				if (ri && ri.checked) {
					l.classList.add('expanded');
					if (panel) panel.classList.add('open');
				} else {
					l.classList.remove('expanded');
					if (panel) panel.classList.remove('open');
				}
			});
		});
	});

	// --- Data for State Panels ---
	const stateData = {
		'amazonas': [
			'C.C. El Monstruo',
			'C.C. Las Maravilla',
			'Parque Comercial Amazonia'
		],
		'anzoategui': [
			'Lechería: C.C. Plaza Mayor'
		],
		'apure': [
			'C.C. Ayah'
		],
		'aragua': [
			'Central Station Mall',
			'C.C. Las Américas',
			'C.C. Parque Aragua',
			'C.C. Parque Los Aviadores',
			'Palma Center'
		],
		'barinas': [
			'Barinas: C.C. Cima Plaza'
		],
		'bolivar': [
			'C.C. Ciudad Alta Vista I',
			'C.C. Ciudad Alta Vista II',
			'C.C. Ikabarú',
			'Orinokia Mall'
		],
		'carabobo': [
			'Central Madeirense Express (Naguanagua)',
			'C.C. Metrópolis',
			'C.C. Paseo Las Industrias',
			'C.C. Sambil Valencia',
			'C.C. Mango Shopping Naguanagua'
		],
		'cojedes': [
			'C.C. Gran San Antonio'
		],
		'delta-amacuro': [
			'No Disponible'
		],
		'distrito-capital': [
			'Caracas: C.C. El Recreo',
			'Caracas: C.C. Los Próceres',
			'Caracas: C.C. Multiplaza Paraíso'
		],
		'falcon': [
			'Punto Fijo: C.C. Las Virtudes',
			'Punto Fijo: C.C. Sambil Paraguaná'
		],
		'guarico': [
			'C.C. La Pascua',
			'C.C. Traki (Valle de la Pascua)'
		],
		'la-guaira': [
			'Maiquetía: C.C. Planeta Sotavento'
		],
		'lara': [
			'Barquisimeto: C.C. Metrópolis'
		],
		'merida': [
			'Mérida: C.C. Alto Prado'
		],
		'miranda': [
			'Área metropolitana: C.C. Galerías Los Naranjos',
			'Área metropolitana: C.C. Paseo El Hatillo',
			'Área metropolitana: C.C. Sambil Chacao',
			'Área metropolitana: Centro San Ignacio',
			'Área metropolitana: C.C. Tolón',
			'Área metropolitana: Parque Cerro Verde',
			'Guatire: C.C. Buenaventura Vista Place'
		],
		'monagas': [
			'C.C. La Cascada',
			'C.C. Monagas Plaza'
		],
		'nueva-esparta': [
			'Pampatar: C.C. Parque Costazul'
		],
		'portuguesa': [
			'C.C. Buenaventura',
			'Ciudad Comercial Llano Mall'
		],
		'sucre': [
			'Cumaná: C.C. Marina Plaza'
		],
		'tachira': [
			'C.C. Sambil San Cristóbal'
		],
		'trujillo': [
			'Valera: C.C. Valera Plaza'
		],
		'yaracuy': [
			'C.C. San Felipe Plaza'
		],
		'zulia': [
			'Cabimas: C.C. Costa Mall',
			'Maracaibo: C.C. Galerías Mall',
			'Maracaibo: C.C. Lago Mall',
			'Maracaibo: Mall Paseo San Francisco'
		]
	};

	// --- Populate Panels with State Data ---
	try {
		labels.forEach(label => {
			const stateId = label.getAttribute('for');
			const panel = label.nextElementSibling;
			const locations = stateData[stateId];

			if (panel && panel.classList.contains('type-panel') && locations) {
				// Clear existing rows
				panel.innerHTML = '';

				// Create and append new rows
				locations.forEach(locationText => {
					const row = document.createElement('div');
					row.className = 'row';
					row.tabIndex = 0;
					row.textContent = locationText;
					panel.appendChild(row);
				});
			}
		});
	} catch (err) {
		console.error("Error populating state panels:", err);
	}

	// Keep the populated panel template so it can be restored after 'Listo' removes panels.
	if (examplePanel) {
		savedPanelTemplate = examplePanel.cloneNode(true);
		savedPanelTemplate.classList.remove('open');
		setHidden(savedPanelTemplate, false);
	}

	// --- Footer Icon Navigation ---
	// helper: activate footer icon by aria-label or visible text
	function activateFooterByLabel(label) {
		try {
			const footerIconsContainer = document.querySelector('.footer-icons');
			if (!footerIconsContainer) return;
			const links = Array.from(footerIconsContainer.querySelectorAll('.footer-link'));
			let target = links.find(l => (l.getAttribute('aria-label') || '').toLowerCase() === (label || '').toLowerCase());
			if (!target) {
				// try matching by visible span/text
				target = links.find(l => (l.textContent || '').trim().toLowerCase() === (label || '').toLowerCase());
			}
			if (!target) return;
			const img = target.querySelector('img');
			if (!img) return;
			// restore previous
			if (window._activeFooterLink && window._activeFooterLink !== target) {
				const prevImg = window._activeFooterLink.querySelector('img');
				if (prevImg) {
					const orig = prevImg.dataset && prevImg.dataset.origSrc ? prevImg.dataset.origSrc : prevImg.getAttribute('src');
					if (orig) prevImg.setAttribute('src', orig);
				}
			}
			// set new
			const blue = img.dataset && img.dataset.blueSrc ? img.dataset.blueSrc : (img.getAttribute('src') || '').replace(/\.png$/i, '_blue.png');
			if (blue) img.setAttribute('src', blue);
						// set span color for active
						try {
							const span = target.querySelector('span');
							if (span) span.style.color = '#26a9e1';
							// ensure previous active span is restored
							if (window._activeFooterLink && window._activeFooterLink !== target) {
								const prevSpan = window._activeFooterLink.querySelector('span');
								if (prevSpan && prevSpan.dataset && prevSpan.dataset.origColor) {
									prevSpan.style.color = prevSpan.dataset.origColor;
								} else if (prevSpan) {
									prevSpan.style.color = '';
								}
							}
						} catch (err) {}
						window._activeFooterLink = target;
		} catch (err) { console.debug('activateFooterByLabel error', err); }
	}

	try {
		// Use delegation to ensure clicks are handled even if nodes are replaced.
		const footerIconsContainer = document.querySelector('.footer-icons');
		window._activeFooterLink = window._activeFooterLink || null;
		// initialize original and blue src for each footer img
		if (footerIconsContainer) {
			const imgs = footerIconsContainer.querySelectorAll('.footer-link img');
			imgs.forEach(img => {
				try {
					const orig = img.getAttribute('src') || img.src || '';
					img.dataset.origSrc = orig;
					img.dataset.blueSrc = orig.replace(/\.png$/i, '_blue.png');
					// store original color of the associated text span
					try {
						const link = img.closest && img.closest('.footer-link');
						if (link) {
							const span = link.querySelector('span');
							if (span) {
								const cs = window.getComputedStyle(span);
								span.dataset.origColor = cs && cs.color ? cs.color : 'white';
							}
						}
					} catch (err) {}
				} catch (err) {}
			});
		}
		if (footerIconsContainer) {
			// delegating click handler
			footerIconsContainer.addEventListener('click', function (e) {
				e.preventDefault();
				const link = e.target.closest && e.target.closest('.footer-link');
				if (!link) return;
				// Keep the receipt screen active until its explicit "Listo" action.
				if (document.getElementById('form_6')) {
					e.stopPropagation();
					return;
				}
				const synopsisDialog = document.getElementById('movie-synopsis-dialog');
				const synopsisCloseButton = synopsisDialog && synopsisDialog.querySelector('button');
				if (synopsisCloseButton) synopsisCloseButton.click();
				const label = link.getAttribute('aria-label') || (link.textContent && link.textContent.trim());
				// Debug log
				try { console.debug('[footer click] label=', label); } catch (err) {}
				// set header immediately
				try {
					const headerH1 = document.querySelector('header h1');
					if (headerH1) {
						const strong = headerH1.querySelector('strong');
						const titleMap = {
							'Cartelera': 'Cartelera',
							'Cines': 'Cines',
							'Formato': 'Formato',
							'Estrenos': 'Estrenos',
							'Info': 'Cuenta',
							'Cuenta': 'Cuenta'
						};
						const newTitle = titleMap[label] || label || 'Ciudad';
						if (strong) strong.textContent = newTitle; else headerH1.textContent = newTitle;
					}
				} catch (err) {}
				// icon swap: restore previous and set new
				try {
					const img = link.querySelector('img');
					if (img) {
						if (window._activeFooterLink && window._activeFooterLink !== link) {
							const prevImg = window._activeFooterLink.querySelector('img');
							const prevSpan = window._activeFooterLink.querySelector('span');
							if (prevImg && prevImg.dataset && prevImg.dataset.origSrc) {
								prevImg.setAttribute('src', prevImg.dataset.origSrc);
							}
							if (prevSpan && prevSpan.dataset && prevSpan.dataset.origColor) {
								prevSpan.style.color = prevSpan.dataset.origColor;
							} else if (prevSpan) {
								prevSpan.style.color = '';
							}
						}
						// set current to blue (if available) and change text color
						const span = link.querySelector('span');
						if (img.dataset && img.dataset.blueSrc) img.setAttribute('src', img.dataset.blueSrc);
						if (span) span.style.color = '#26a9e1';
						window._activeFooterLink = link;
					}
				} catch (err) {}
				// call the relevant action
				switch ((label || '').toLowerCase()) {
					case 'cartelera': goToForm2(); break;
					case 'cines': showCinesView(); break;
					case 'formato': showFormatoView(); break;
					case 'estrenos': showEstrenosView(); break;
					case 'info':
					case 'cuenta': showAccountView(); break;
					default: break;
				}
			});
		}
	} catch(err) { console.error("Error setting up footer navigation:", err); }
});

// Twitter: @davidkpiano
