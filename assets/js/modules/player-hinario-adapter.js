/* Adaptador inteligente de MusicXML completo (4 vozes S/C/T/B) por instrumento, voz, cores, dedilhado e arcadas. */
(function () {
  'use strict';

  var STEP_TO_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var STEPS_CYCLE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

  /* Normaliza aliases de IDs de instrumentos entre app-main.js ('violino') e catalog.json ('violin'). */
  function normalizeInstrumentId(rawId) {
    var k = String(rawId || '').trim().toLowerCase();
    if (k === 'violino' || k === 'violin') return 'violin';
    if (k === 'clarineta' || k === 'clarinete') return 'clarinete';
    if (k === 'cello' || k === 'violoncelo') return 'violoncelo';
    if (k === 'sax' || k === 'saxofone') return 'saxofone';
    return k;
  }

  /* Paleta oficial de cordas do gem-tools (identica ao padrao dos arquivos de violino/viola/cello). */
  var STRING_INSTRUMENTS = {
    violin: {
      name: 'Violino',
      clef: { sign: 'G', line: 2 },
      strings: [
        { name: 'G', openMidi: 55, color: '#FF0000' }, /* Sol3 */
        { name: 'D', openMidi: 62, color: '#FFC107' }, /* Re4  */
        { name: 'A', openMidi: 69, color: '#2196F3' }, /* La4  */
        { name: 'E', openMidi: 76, color: '#4CAF50' }  /* Mi5  */
      ]
    },
    viola: {
      name: 'Viola',
      clef: { sign: 'C', line: 3 },
      strings: [
        { name: 'C', openMidi: 48, color: '#9C27B0' }, /* Do3  */
        { name: 'G', openMidi: 55, color: '#FF0000' }, /* Sol3 */
        { name: 'D', openMidi: 62, color: '#FFC107' }, /* Re4  */
        { name: 'A', openMidi: 69, color: '#2196F3' }  /* La4  */
      ]
    },
    violoncelo: {
      name: 'Violoncelo',
      clef: { sign: 'F', line: 4 },
      strings: [
        { name: 'C', openMidi: 36, color: '#9C27B0' }, /* Do2  */
        { name: 'G', openMidi: 43, color: '#FF0000' }, /* Sol2 */
        { name: 'D', openMidi: 50, color: '#FFC107' }, /* Re3  */
        { name: 'A', openMidi: 57, color: '#2196F3' }  /* La3  */
      ]
    }
  };

  /* Regras de transposicao escrita (em relacao a partitura em Do) e clave por instrumento (padrao MOO CCB). */
  var INSTRUMENT_PROFILES = {
    violin:     { isString: true,  chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c'] },
    viola:      { isString: true,  chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'C', line: 3 }, applyClefVoices: ['c', 't'] },
    violoncelo: { isString: true,  chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'F', line: 4 }, applyClefVoices: ['t', 'b'] },
    flauta:     { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c'], autoOctaveUpBelowMidi: 60 },
    oboe:       { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c'] },
    clarinete:  { isString: false, chromatic: 2,  diatonic: 1,  fifthsDelta: 2, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c', 't'] },
    saxofone:   { isString: false, chromatic: 9,  diatonic: 5,  fifthsDelta: 3, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c', 't'] },
    fagote:     { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'F', line: 4 }, applyClefVoices: ['t', 'b'] },
    trompete:   { isString: false, chromatic: 2,  diatonic: 1,  fifthsDelta: 2, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c'] },
    trompa:     { isString: false, chromatic: 7,  diatonic: 4,  fifthsDelta: 1, preferredClef: { sign: 'G', line: 2 }, applyClefVoices: ['s', 'c', 't'] },
    trombone:   { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'F', line: 4 }, applyClefVoices: ['t', 'b'] },
    tuba:       { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: { sign: 'F', line: 4 }, applyClefVoices: ['t', 'b'] },
    orgao:      { isString: false, chromatic: 0,  diatonic: 0,  fifthsDelta: 0, preferredClef: null,                   applyClefVoices: [] }
  };

  var VOICE_META = {
    s: { label: 'Soprano',   partIndex: 0, voiceNum: '1', pickTop: true  },
    c: { label: 'Contralto', partIndex: 0, voiceNum: '2', pickTop: false },
    t: { label: 'Tenor',     partIndex: 1, voiceNum: '1', pickTop: true  },
    b: { label: 'Baixo',     partIndex: 1, voiceNum: '2', pickTop: false }
  };

  function parseAdapterHash(pathStr) {
    var raw = String(pathStr || '');
    var hashIdx = raw.indexOf('#');
    if (hashIdx < 0) return { baseUrl: raw, voice: '', instrumentId: '', isAdapter: false };
    var baseUrl = raw.slice(0, hashIdx);
    var hash = raw.slice(hashIdx + 1);
    var params = {};
    hash.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv.length === 2) {
        params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1]);
      }
    });
    var voice = String(params.voice || '').toLowerCase();
    var inst = normalizeInstrumentId(params.inst || '');
    var title = String(params.title || '').trim();
    return {
      baseUrl: baseUrl,
      voice: voice,
      instrumentId: inst,
      title: title,
      isAdapter: !!voice
    };
  }

  function pitchToMidi(step, alter, octave) {
    var base = STEP_TO_SEMITONE[String(step || 'C').toUpperCase()];
    if (base == null) return null;
    return (Number(octave) + 1) * 12 + base + (Number(alter) || 0);
  }

  function noteElementMidi(noteEl) {
    var pitchEl = noteEl ? noteEl.querySelector('pitch') : null;
    if (!pitchEl) return null;
    var st = pitchEl.querySelector('step');
    var al = pitchEl.querySelector('alter');
    var oc = pitchEl.querySelector('octave');
    if (!st || !oc) return null;
    return pitchToMidi(st.textContent, al ? al.textContent : 0, oc.textContent);
  }

  function transposePitchNode(pitchEl, diatonicDelta, chromaticDelta) {
    if (!pitchEl || (!diatonicDelta && !chromaticDelta)) return;
    var stepEl = pitchEl.querySelector('step');
    var octEl = pitchEl.querySelector('octave');
    if (!stepEl || !octEl) return;
    var alterEl = pitchEl.querySelector('alter');
    var oldStep = String(stepEl.textContent || 'C').trim().toUpperCase();
    var oldOct = parseInt(octEl.textContent, 10);
    var oldAlter = alterEl ? parseInt(alterEl.textContent, 10) : 0;
    var oldMidi = pitchToMidi(oldStep, oldAlter, oldOct);
    if (oldMidi == null) return;

    var oldStepIdx = STEPS_CYCLE.indexOf(oldStep);
    if (oldStepIdx < 0) return;
    var totalSteps = oldOct * 7 + oldStepIdx + diatonicDelta;
    var newOct = Math.floor(totalSteps / 7);
    var newStepIdx = ((totalSteps % 7) + 7) % 7;
    var newStep = STEPS_CYCLE[newStepIdx];

    var targetMidi = oldMidi + chromaticDelta;
    var naturalNewMidi = pitchToMidi(newStep, 0, newOct);
    var newAlter = targetMidi - naturalNewMidi;

    stepEl.textContent = newStep;
    octEl.textContent = String(newOct);
    if (newAlter === 0) {
      if (alterEl && alterEl.parentNode) alterEl.parentNode.removeChild(alterEl);
    } else {
      if (!alterEl) {
        alterEl = pitchEl.ownerDocument.createElement('alter');
        pitchEl.insertBefore(alterEl, octEl);
      }
      alterEl.textContent = String(newAlter);
    }
  }

  /* Calcula corda e dedilhado de 1a posicao para violino, viola ou violoncelo. */
  function computeStringFingering(midi, instKey) {
    var cfg = STRING_INSTRUMENTS[instKey];
    if (!cfg || midi == null) return null;
    var strings = cfg.strings;
    var chosen = strings[0];
    for (var i = strings.length - 1; i >= 0; i--) {
      if (midi >= strings[i].openMidi) {
        chosen = strings[i];
        break;
      }
    }
    var diff = midi - chosen.openMidi;
    var finger = '';
    if (instKey === 'violoncelo') {
      if (diff <= 0) finger = '0';
      else if (diff <= 2) finger = '1';
      else if (diff === 3) finger = '2';
      else if (diff === 4) finger = '3';
      else if (diff <= 6) finger = '4';
    } else {
      if (diff <= 0) finger = '0';
      else if (diff <= 2) finger = '1';
      else if (diff <= 4) finger = '2';
      else if (diff <= 6) finger = '3';
      else if (diff <= 8) finger = '4';
    }
    return {
      color: chosen.color,
      finger: finger,
      stringName: chosen.name
    };
  }

  function ensureTechnicalContainer(doc, noteEl) {
    var notations = noteEl.querySelector('notations');
    if (!notations) {
      notations = doc.createElement('notations');
      noteEl.appendChild(notations);
    }
    var technical = notations.querySelector('technical');
    if (!technical) {
      technical = doc.createElement('technical');
      notations.appendChild(technical);
    }
    return technical;
  }

  function isMeasurePickup(measureEl, divisions, beats, beatType) {
    if (!measureEl || !divisions || !beats || !beatType) return false;
    var expectedDur = divisions * beats * (4 / beatType);
    var totalDur = 0;
    var notes = measureEl.children;
    for (var i = 0; i < notes.length; i++) {
      var el = notes[i];
      if (el.tagName !== 'note') continue;
      if (el.querySelector('chord') || el.querySelector('grace')) continue;
      var dEl = el.querySelector('duration');
      if (dEl) totalDur += parseInt(dEl.textContent, 10) || 0;
    }
    return totalDur > 0 && totalDur < expectedDur - 0.01;
  }

  /* Reconstroi a linha do tempo exata de um compasso separando voice 1 (S/T) e voice 2 (C/B),
     respeitando <backup> e <forward>, para que C/B nunca perca tempos quando o MuseScore
     volta a unir as vozes em acorde na voice 1, e S/T nunca perca silabas de letra que estavam em voice 2. */
  function extractVoiceEventsFromMeasure(doc, measure, voiceNum, pickTop, keepLyrics) {
    var nodes = Array.prototype.slice.call(measure.children);
    var v1Timeline = [];
    var v2Timeline = [];
    var nonNoteElements = [];
    var cursor = 0;

    var idx = 0;
    while (idx < nodes.length) {
      var child = nodes[idx];
      var tag = child.tagName;

      if (tag === 'backup') {
        var bdEl = child.querySelector('duration');
        var bd = bdEl ? (parseInt(bdEl.textContent, 10) || 0) : 0;
        cursor = Math.max(0, cursor - bd);
        idx++;
        continue;
      }
      if (tag === 'forward') {
        var fdEl = child.querySelector('duration');
        var fd = fdEl ? (parseInt(fdEl.textContent, 10) || 0) : 0;
        cursor += fd;
        idx++;
        continue;
      }
      if (tag !== 'note') {
        nonNoteElements.push({ el: child, isBarline: tag === 'barline' });
        idx++;
        continue;
      }

      /* Agrupa nota base + todas as <note><chord/> seguintes */
      var group = [child];
      var j = idx + 1;
      while (j < nodes.length && nodes[j].tagName === 'note' && nodes[j].querySelector('chord')) {
        group.push(nodes[j]);
        j++;
      }

      var vEl = child.querySelector('voice');
      var noteVoice = vEl ? String(vEl.textContent).trim() : '1';
      var isGrace = !!child.querySelector('grace');
      var durEl = child.querySelector('duration');
      var dur = isGrace ? 0 : (durEl ? (parseInt(durEl.textContent, 10) || 0) : 0);

      var evObj = {
        start: cursor,
        dur: dur,
        isGrace: isGrace,
        notes: group
      };
      if (noteVoice === '2') {
        v2Timeline.push(evObj);
      } else {
        v1Timeline.push(evObj);
      }

      cursor += dur;
      idx = j;
    }

    function pickNoteFromGroup(group, chooseTop, shouldKeepLyrics, extraLyricSourceGroup) {
      var collectedLyrics = [];
      if (shouldKeepLyrics) {
        group.forEach(function (n) {
          Array.prototype.slice.call(n.querySelectorAll('lyric')).forEach(function (ly) {
            collectedLyrics.push(ly.cloneNode(true));
          });
        });
        /* Se a letra desta silaba estava na outra voz no mesmo instante (ex: Hino 160 comp. 2 "mi") */
        if (!collectedLyrics.length && extraLyricSourceGroup) {
          extraLyricSourceGroup.forEach(function (n) {
            Array.prototype.slice.call(n.querySelectorAll('lyric')).forEach(function (ly) {
              collectedLyrics.push(ly.cloneNode(true));
            });
          });
        }
      }

      var chosen = group[0];
      var chosenMidi = noteElementMidi(chosen);
      for (var g = 1; g < group.length; g++) {
        var m = noteElementMidi(group[g]);
        if (m == null) continue;
        if (chosenMidi == null || (chooseTop ? m > chosenMidi : m < chosenMidi)) {
          chosen = group[g];
          chosenMidi = m;
        }
      }

      var clone = chosen.cloneNode(true);
      var chordTag = clone.querySelector('chord');
      if (chordTag && chordTag.parentNode) chordTag.parentNode.removeChild(chordTag);
      var vTag = clone.querySelector('voice');
      if (vTag) vTag.textContent = '1';
      var stemTag = clone.querySelector('stem');
      if (stemTag && stemTag.parentNode) stemTag.parentNode.removeChild(stemTag);

      /* Preserva <fermata> se ela estava anexada em qualquer nota do acorde (ex: nota base) */
      if (!clone.querySelector('fermata')) {
        for (var fg = 0; fg < group.length; fg++) {
          var srcFerm = group[fg].querySelector('fermata');
          if (srcFerm) {
            var cloneNot = clone.querySelector('notations');
            if (!cloneNot) {
              cloneNot = doc.createElement('notations');
              clone.appendChild(cloneNot);
            }
            cloneNot.appendChild(srcFerm.cloneNode(true));
            break;
          }
        }
      }

      /* Limpa lyrics existentes no clone e recoloca apenas se keepLyrics=true */
      Array.prototype.slice.call(clone.querySelectorAll('lyric')).forEach(function (ly) {
        if (ly.parentNode) ly.parentNode.removeChild(ly);
      });
      if (shouldKeepLyrics && collectedLyrics.length) {
        collectedLyrics.forEach(function (ly) { clone.appendChild(ly); });
      }
      return clone;
    }

    function isHiddenRestEvent(ev) {
      if (!ev || !ev.notes || ev.notes.length !== 1) return false;
      var n0 = ev.notes[0];
      if (!n0 || !n0.querySelector('rest')) return false;
      return String(n0.getAttribute('print-object') || '').toLowerCase() === 'no';
    }

    var finalNotes = [];
    if (voiceNum === '1' || !v2Timeline.length) {
      /* Soprano / Tenor (ou compasso sem voice 2 separada):
         usa v1Timeline, mas quando v1 tem pausa oculta (print-object="no") e v2 contem
         acordes/notas naquele intervalo (muito comum no Hinario 5 CCB, ex: Hino 1 Tenor M5-M7),
         extrai a nota aguda (pickTop) de v2 naquele trecho. */
      for (var a = 0; a < v1Timeline.length; a++) {
        var ev1 = v1Timeline[a];
        if (voiceNum === '1' && v2Timeline.length && isHiddenRestEvent(ev1) && ev1.dur > 0) {
          var segStart = ev1.start;
          var segEnd = ev1.start + ev1.dur;
          var v2Covering = [];
          for (var c2 = 0; c2 < v2Timeline.length; c2++) {
            var e2 = v2Timeline[c2];
            if (e2.isGrace) continue;
            if (e2.start >= segStart && e2.start < segEnd && !isHiddenRestEvent(e2)) {
              v2Covering.push(e2);
            }
          }
          if (v2Covering.length) {
            for (var vc = 0; vc < v2Covering.length; vc++) {
              finalNotes.push(pickNoteFromGroup(v2Covering[vc].notes, true, keepLyrics, null));
            }
            continue;
          }
        }
        var matchingV2 = null;
        if (keepLyrics && v2Timeline.length) {
          for (var b = 0; b < v2Timeline.length; b++) {
            if (v2Timeline[b].start === ev1.start) {
              matchingV2 = v2Timeline[b].notes;
              break;
            }
          }
        }
        finalNotes.push(pickNoteFromGroup(ev1.notes, pickTop, keepLyrics, matchingV2));
      }
    } else {
      /* Contralto / Baixo em compasso com voice 2 parcial ou completa:
         preenche toda a duracao do compasso usando v2 onde existe (exceto pausa oculta)
         e caindo para v1 (nota grave) nos trechos de <forward> ou pausa oculta. */
      var totalDur = 0;
      v1Timeline.forEach(function (e) { if (e.start + e.dur > totalDur) totalDur = e.start + e.dur; });
      v2Timeline.forEach(function (e) { if (e.start + e.dur > totalDur) totalDur = e.start + e.dur; });

      var t = 0;
      var guard = 0;
      while (t < totalDur && guard < 256) {
        guard++;
        /* Procura evento de v2 exatamente em t */
        var ev2Match = null;
        for (var k2 = 0; k2 < v2Timeline.length; k2++) {
          if (!v2Timeline[k2].isGrace && v2Timeline[k2].start === t) {
            ev2Match = v2Timeline[k2];
            break;
          }
        }
        if (ev2Match && !isHiddenRestEvent(ev2Match)) {
          finalNotes.push(pickNoteFromGroup(ev2Match.notes, false, keepLyrics, null));
          t += Math.max(1, ev2Match.dur);
          continue;
        }
        /* Senao, usa o evento de v1 em t (acorde ou unissono) pegando a nota mais grave */
        var ev1Match = null;
        for (var k1 = 0; k1 < v1Timeline.length; k1++) {
          if (!v1Timeline[k1].isGrace && v1Timeline[k1].start === t) {
            ev1Match = v1Timeline[k1];
            break;
          }
        }
        if (ev1Match && !isHiddenRestEvent(ev1Match)) {
          finalNotes.push(pickNoteFromGroup(ev1Match.notes, false, keepLyrics, null));
          t += Math.max(1, ev1Match.dur);
          continue;
        }
        if (ev2Match) {
          finalNotes.push(pickNoteFromGroup(ev2Match.notes, false, keepLyrics, null));
          t += Math.max(1, ev2Match.dur);
          continue;
        }
        /* Se t caiu no meio de um evento anterior (ritmos cruzados), avanca para o proximo ponto disponivel */
        var nextT = totalDur;
        v2Timeline.forEach(function (e) { if (e.start > t && e.start < nextT) nextT = e.start; });
        v1Timeline.forEach(function (e) { if (e.start > t && e.start < nextT) nextT = e.start; });
        if (nextT <= t) break;
        t = nextT;
      }
    }

    /* Reconstroi os filhos do compasso na ordem valida do MusicXML:
       cabecalhos/attributes/directions -> notas -> barlines */
    while (measure.firstChild) {
      measure.removeChild(measure.firstChild);
    }
    var barlines = [];
    nonNoteElements.forEach(function (item) {
      if (item.isBarline) barlines.push(item.el);
      else measure.appendChild(item.el);
    });
    finalNotes.forEach(function (nEl) {
      measure.appendChild(nEl);
    });
    barlines.forEach(function (bEl) {
      measure.appendChild(bEl);
    });
  }

  /* Limpa posicionamentos rigidos do MuseScore que quebram o layout fluido no OSMD. */
  function cleanMuseScoreLayout(doc, targetPart) {
    var defaults = doc.querySelector('defaults');
    if (defaults && defaults.parentNode) {
      defaults.parentNode.removeChild(defaults);
    }
    var measures = targetPart.querySelectorAll('measure');
    for (var m = 0; m < measures.length; m++) {
      var measure = measures[m];
      measure.removeAttribute('width');
      var prints = Array.prototype.slice.call(measure.querySelectorAll('print'));
      for (var p = 0; p < prints.length; p++) {
        if (prints[p].parentNode) prints[p].parentNode.removeChild(prints[p]);
      }
      /* Converte <harmony><kind text="*">none</kind></harmony> (truque do MuseScore para asterisco/respiracao)
         em <direction><words>*</words></direction>, evitando que o OSMD desenhe "N.C." (No Chord). */
      var harmonies = Array.prototype.slice.call(measure.querySelectorAll('harmony'));
      for (var h = 0; h < harmonies.length; h++) {
        var harm = harmonies[h];
        var kindEl = harm.querySelector('kind');
        var kindVal = kindEl ? String(kindEl.textContent || '').trim().toLowerCase() : '';
        if (kindVal === 'none') {
          var customText = kindEl ? String(kindEl.getAttribute('text') || '').trim() : '';
          if (customText && harm.parentNode) {
            var dirEl = doc.createElement('direction');
            dirEl.setAttribute('placement', 'above');
            var dtEl = doc.createElement('direction-type');
            var wEl = doc.createElement('words');
            wEl.setAttribute('font-weight', 'bold');
            wEl.textContent = customText;
            dtEl.appendChild(wEl);
            dirEl.appendChild(dtEl);
            harm.parentNode.insertBefore(dirEl, harm);
          }
          if (harm.parentNode) harm.parentNode.removeChild(harm);
        }
      }

      /* Limpa parentese "(" solto criado pelo MuseScore antes do metronomo */
      var directions = Array.prototype.slice.call(measure.querySelectorAll('direction'));
      for (var d = 0; d < directions.length; d++) {
        var dir = directions[d];
        var wordsEls = Array.prototype.slice.call(dir.querySelectorAll('direction-type > words'));
        for (var w = 0; w < wordsEls.length; w++) {
          var txt = String(wordsEls[w].textContent || '').trim();
          if (txt === '(' || txt === ')') {
            var dt = wordsEls[w].parentNode;
            if (dt && dt.parentNode) dt.parentNode.removeChild(dt);
          } else if (txt.indexOf(')') >= 0 && dir.querySelector('metronome')) {
            wordsEls[w].textContent = txt.replace(/[()]/g, '');
          }
        }
      }
      /* Remove coordenadas rigidas das notas e letras para o OSMD espacar igual ao hinario real */
      var notes = measure.querySelectorAll('note');
      for (var n = 0; n < notes.length; n++) {
        notes[n].removeAttribute('default-x');
        notes[n].removeAttribute('default-y');
        var lyrics = notes[n].querySelectorAll('lyric');
        for (var ly = 0; ly < lyrics.length; ly++) {
          var lyricEl = lyrics[ly];
          lyricEl.removeAttribute('default-x');
          lyricEl.removeAttribute('default-y');
          lyricEl.removeAttribute('relative-x');
          lyricEl.removeAttribute('relative-y');
          /* Substitui glifos privados SMuFL de elisao (MScore Text \uE550-\uE552) que viram quadrado no navegador */
          var textEls = Array.prototype.slice.call(lyricEl.querySelectorAll('text'));
          if (textEls.length) {
            var merged = textEls.map(function (tEl) {
              return String(tEl.textContent || '').replace(/[\uE550-\uE552\u203F]/g, '_');
            }).join('');
            textEls[0].textContent = merged;
            textEls[0].removeAttribute('font-family');
            for (var tx = 1; tx < textEls.length; tx++) {
              if (textEls[tx].parentNode) textEls[tx].parentNode.removeChild(textEls[tx]);
            }
          }
        }
      }
    }
  }

  /* Aplica cores por corda, dedilhado e arcadas estilo Hinario de Cordas CCB:
     marca apenas na 1a nota do hino e em retomadas/inicio de frase apos pausa, respiracao ou fermata
     (sem poluir todas as notas que seguem alternancia natural). */
  function applyStringEnhancements(doc, partEl, instKey) {
    var measures = partEl.querySelectorAll('measure');
    var divisions = 2;
    var beats = 4;
    var beatType = 4;
    var nextBow = 'down';
    var lastBowUsed = '';
    var inSlur = false;
    var isFirstNote = true;
    var prevWasPhraseBreak = false;

    for (var mIdx = 0; mIdx < measures.length; mIdx++) {
      var measure = measures[mIdx];
      var attr = measure.querySelector('attributes');
      if (attr) {
        var divEl = attr.querySelector('divisions');
        if (divEl) divisions = parseInt(divEl.textContent, 10) || divisions;
        var timeEl = attr.querySelector('time');
        if (timeEl) {
          var bEl = timeEl.querySelector('beats');
          var btEl = timeEl.querySelector('beat-type');
          if (bEl) beats = parseInt(bEl.textContent, 10) || beats;
          if (btEl) beatType = parseInt(btEl.textContent, 10) || beatType;
        }
      }

      if (mIdx === 0) {
        nextBow = isMeasurePickup(measure, divisions, beats, beatType) ? 'up' : 'down';
      }

      /* Inicio de Coro (rehearsal / words "Coro") tambem inicia nova frase */
      var dirWords = measure.querySelectorAll('direction-type > words, direction-type > rehearsal');
      for (var dw = 0; dw < dirWords.length; dw++) {
        if (/coro/i.test(String(dirWords[dw].textContent || ''))) {
          prevWasPhraseBreak = true;
          break;
        }
      }

      var beatPos = 0;
      var beatDur = divisions * (4 / beatType);
      var children = measure.children;

      for (var cIdx = 0; cIdx < children.length; cIdx++) {
        var el = children[cIdx];
        if (el.tagName !== 'note') continue;

        var isRest = !!el.querySelector('rest');
        var isChord = !!el.querySelector('chord');
        var durEl = el.querySelector('duration');
        var dur = durEl ? (parseInt(durEl.textContent, 10) || 0) : 0;

        if (isRest) {
          prevWasPhraseBreak = true;
          beatPos += dur;
          continue;
        }

        var midi = noteElementMidi(el);

        /* 1. Cores por corda + dedilhado automatico (1a posicao) */
        var info = computeStringFingering(midi, instKey);
        if (info) {
          el.setAttribute('color', info.color);
          if (info.finger !== '' && !el.querySelector('fingering')) {
            var techF = ensureTechnicalContainer(doc, el);
            var fEl = doc.createElement('fingering');
            fEl.textContent = info.finger;
            techF.appendChild(fEl);
          }
        }

        /* 2. Arcadas estilo Hinario de Cordas: marca apenas inicio do hino e retomadas de frase */
        var hasTieStop = !!el.querySelector('tie[type="stop"]');
        var hasSlurStart = !!el.querySelector('slur[type="start"]');
        var hasSlurStop = !!el.querySelector('slur[type="stop"]');
        var hasBreath = !!el.querySelector('breath-mark');
        var hasFermata = !!el.querySelector('fermata');
        var alreadyHasBow = !!(el.querySelector('up-bow') || el.querySelector('down-bow'));

        if (!isChord && !hasTieStop && !inSlur) {
          var bowForThisNote = nextBow;
          var shouldMarkBow = false;

          if (isFirstNote) {
            shouldMarkBow = true;
            isFirstNote = false;
            prevWasPhraseBreak = false;
          } else if (prevWasPhraseBreak) {
            var isStrongBeat = beatDur > 0 && (Math.abs(beatPos % beatDur) < 0.01) && (Math.round(beatPos / beatDur) === 0);
            bowForThisNote = isStrongBeat ? 'down' : 'up';
            /* Marca quando inicia nova frase apos respiracao/pausa/fermata/coro ou retoma mesma direcao */
            shouldMarkBow = true;
            prevWasPhraseBreak = false;
          }

          if (shouldMarkBow && !alreadyHasBow) {
            var techB = ensureTechnicalContainer(doc, el);
            var bowEl = doc.createElement(bowForThisNote === 'down' ? 'down-bow' : 'up-bow');
            techB.appendChild(bowEl);
          }

          lastBowUsed = bowForThisNote;
          nextBow = (bowForThisNote === 'down') ? 'up' : 'down';
        }

        if (hasSlurStart) inSlur = true;
        if (hasSlurStop) inSlur = false;
        if (hasBreath || hasFermata) prevWasPhraseBreak = true;

        if (!isChord) beatPos += dur;
      }
    }
  }

  function ensureScoreTitle(doc, root, fallbackTitle) {
    var titleText = String(fallbackTitle || '').trim();
    if (!titleText) {
      var creditTitle = doc.querySelector('credit[page="1"] credit-words');
      if (creditTitle && creditTitle.textContent) {
        titleText = String(creditTitle.textContent).trim();
      }
    }
    if (!titleText) return;

    var workEl = root.querySelector('work');
    if (!workEl) {
      workEl = doc.createElement('work');
      root.insertBefore(workEl, root.firstChild);
    }
    var wtEl = workEl.querySelector('work-title');
    if (!wtEl) {
      wtEl = doc.createElement('work-title');
      workEl.appendChild(wtEl);
    }
    wtEl.textContent = titleText;

    var mtEl = root.querySelector('movement-title');
    if (mtEl) mtEl.textContent = titleText;
  }

  /**
   * Extrai uma unica voz (s, c, t ou b) de um MusicXML completo de 4 vozes (Hinario 5 CCB)
   * e adapta clave, transposicao, cores, dedilhado e arcadas para o instrumento selecionado.
   */
  function extractAndAdaptVoice(fullXmlText, voice, instrumentId, titleOverride) {
    var v = String(voice || 's').toLowerCase();
    var meta = VOICE_META[v] || VOICE_META.s;
    var instKey = normalizeInstrumentId(instrumentId);
    var profile = INSTRUMENT_PROFILES[instKey] || {
      isString: false,
      chromatic: 0,
      diatonic: 0,
      fifthsDelta: 0,
      preferredClef: null,
      applyClefVoices: []
    };

    var parser = new DOMParser();
    var doc = parser.parseFromString(String(fullXmlText || ''), 'application/xml');
    if (!doc || doc.getElementsByTagName('parsererror').length) return null;

    var root = doc.querySelector('score-partwise');
    if (!root) return null;

    /* Detecta o numero total de estrofes do hino ANTES de filtrar partes/lyrics
       para que todas as vozes (S, C, T, B) saibam quantas voltas o hino tem. */
    var maxVerseNum = 0;
    var allLyricsOrig = doc.querySelectorAll('lyric[number]');
    for (var lv = 0; lv < allLyricsOrig.length; lv++) {
      var vn = parseInt(allLyricsOrig[lv].getAttribute('number'), 10);
      if (isFinite(vn) && vn > maxVerseNum && vn <= 12) maxVerseNum = vn;
    }
    if (maxVerseNum >= 2) {
      var identEl = root.querySelector('identification');
      if (!identEl) {
        identEl = doc.createElement('identification');
        root.insertBefore(identEl, root.querySelector('part-list') || root.firstChild);
      }
      var miscEl = identEl.querySelector('miscellaneous');
      if (!miscEl) {
        miscEl = doc.createElement('miscellaneous');
        identEl.appendChild(miscEl);
      }
      var vfEl = miscEl.querySelector('miscellaneous-field[name="hinario-verse-count"]');
      if (!vfEl) {
        vfEl = doc.createElement('miscellaneous-field');
        vfEl.setAttribute('name', 'hinario-verse-count');
        miscEl.appendChild(vfEl);
      }
      vfEl.textContent = String(maxVerseNum);
    }

    ensureScoreTitle(doc, root, titleOverride);

    var parts = root.querySelectorAll('part');
    var partList = root.querySelector('part-list');
    if (!parts.length || !partList) return null;

    var targetPartIndex = meta.partIndex < parts.length ? meta.partIndex : 0;
    var targetPart = parts[targetPartIndex];
    var targetPartId = targetPart.getAttribute('id');

    /* Se extrairmos P2 (Tenor/Baixo), copia andamentos (<sound tempo> / <metronome>)
       e barlines com <repeat>/<ending> de P1 para manter sincronismo de tempo, casas e Final. */
    if (targetPartIndex > 0 && parts[0]) {
      var p1Measures = parts[0].querySelectorAll('measure');
      var p2Measures = targetPart.querySelectorAll('measure');
      var mCount = Math.min(p1Measures.length, p2Measures.length);
      for (var tm = 0; tm < mCount; tm++) {
        var p2m = p2Measures[tm];
        if (!p2m.querySelector('sound[tempo]') && !p2m.querySelector('metronome')) {
          var p1Dirs = p1Measures[tm].querySelectorAll('direction');
          for (var td = 0; td < p1Dirs.length; td++) {
            if (p1Dirs[td].querySelector('sound[tempo]') || p1Dirs[td].querySelector('metronome')) {
              var clonedDir = p1Dirs[td].cloneNode(true);
              var attrNode = p2m.querySelector('attributes');
              if (attrNode && attrNode.nextSibling) {
                p2m.insertBefore(clonedDir, attrNode.nextSibling);
              } else {
                p2m.insertBefore(clonedDir, p2m.firstChild);
              }
            }
          }
        }
        if (!p2m.querySelector('repeat') && !p2m.querySelector('ending')) {
          var p1Bars = p1Measures[tm].querySelectorAll('barline');
          for (var tb = 0; tb < p1Bars.length; tb++) {
            if (p1Bars[tb].querySelector('repeat') || p1Bars[tb].querySelector('ending')) {
              p2m.appendChild(p1Bars[tb].cloneNode(true));
            }
          }
        }
      }
    }

    /* Remove todas as outras partes do XML */
    for (var i = parts.length - 1; i >= 0; i--) {
      if (i !== targetPartIndex && parts[i].parentNode) {
        parts[i].parentNode.removeChild(parts[i]);
      }
    }
    var scoreParts = partList.querySelectorAll('score-part');
    for (var j = scoreParts.length - 1; j >= 0; j--) {
      if (scoreParts[j].getAttribute('id') !== targetPartId && scoreParts[j].parentNode) {
        scoreParts[j].parentNode.removeChild(scoreParts[j]);
      }
    }
    var partGroups = partList.querySelectorAll('part-group');
    for (var g = partGroups.length - 1; g >= 0; g--) {
      if (partGroups[g].parentNode) partGroups[g].parentNode.removeChild(partGroups[g]);
    }

    var keptScorePart = partList.querySelector('score-part');
    if (keptScorePart) {
      keptScorePart.setAttribute('id', 'P1');
      var pn = keptScorePart.querySelector('part-name');
      if (pn) pn.textContent = meta.label;
      var pa = keptScorePart.querySelector('part-abbreviation');
      if (pa) pa.textContent = v.toUpperCase();
    }
    targetPart.setAttribute('id', 'P1');

    var measures = targetPart.querySelectorAll('measure');
    var shouldApplyClef = !!(profile.preferredClef && profile.applyClefVoices.indexOf(v) >= 0);

    for (var m = 0; m < measures.length; m++) {
      var measure = measures[m];

      /* Reconstroi a linha do tempo exata da voz alvo no compasso (respeitando backup/forward e acordes) */
      extractVoiceEventsFromMeasure(doc, measure, meta.voiceNum, meta.pickTop, v === 's');

      /* Ajusta atributos de armadura/transposicao e clave no compasso */
      var attrNodes = measure.querySelectorAll('attributes');
      for (var an = 0; an < attrNodes.length; an++) {
        var child = attrNodes[an];
        if (profile.fifthsDelta) {
          var fifthsEl = child.querySelector('key > fifths');
          if (fifthsEl) {
            var oldFifths = parseInt(fifthsEl.textContent, 10) || 0;
            var newFifths = oldFifths + profile.fifthsDelta;
            if (newFifths > 7) newFifths -= 12;
            if (newFifths < -7) newFifths += 12;
            fifthsEl.textContent = String(newFifths);
          }
          if (m === 0 && !child.querySelector('transpose')) {
            var trEl = doc.createElement('transpose');
            var dEl = doc.createElement('diatonic');
            dEl.textContent = String(-profile.diatonic);
            var cEl = doc.createElement('chromatic');
            cEl.textContent = String(-profile.chromatic);
            trEl.appendChild(dEl);
            trEl.appendChild(cEl);
            child.appendChild(trEl);
          }
        }
        if (shouldApplyClef) {
          var clefEl = child.querySelector('clef');
          if (clefEl) {
            var signEl = clefEl.querySelector('sign');
            var lineEl = clefEl.querySelector('line');
            if (signEl) signEl.textContent = profile.preferredClef.sign;
            if (lineEl) lineEl.textContent = String(profile.preferredClef.line);
          }
        }
      }

      /* Transposicao (Sib / Mib / Fa) apos separar a voz */
      if (profile.chromatic || profile.diatonic) {
        var mNotes = measure.querySelectorAll('note > pitch');
        for (var np = 0; np < mNotes.length; np++) {
          transposePitchNode(mNotes[np], profile.diatonic, profile.chromatic);
        }
      }
    }

    /* Oitavacao automatica conforme extensao do instrumento (ex: Flauta sobe 8a acima se descer abaixo de Do4;
       Tenor em Clarineta/Trompa/Sax sobe 8a acima se ficar abaixo de Sol3 na Clave de Sol). */
    var octaveShift = 0;
    if (profile.autoOctaveUpBelowMidi && (v === 's' || v === 'c')) {
      var minPartMidi = Infinity;
      var allPartNotes = targetPart.querySelectorAll('note');
      for (var pnIdx = 0; pnIdx < allPartNotes.length; pnIdx++) {
        var nm = noteElementMidi(allPartNotes[pnIdx]);
        if (nm != null && nm < minPartMidi) minPartMidi = nm;
      }
      if (isFinite(minPartMidi) && minPartMidi < profile.autoOctaveUpBelowMidi) {
        octaveShift = 1;
      }
    } else if ((instKey === 'clarinete' || instKey === 'trompa' || instKey === 'saxofone') && v === 't') {
      var minTenorMidi = Infinity;
      var allTenorNotes = targetPart.querySelectorAll('note');
      for (var tnIdx = 0; tnIdx < allTenorNotes.length; tnIdx++) {
        var tnm = noteElementMidi(allTenorNotes[tnIdx]);
        if (tnm != null && tnm < minTenorMidi) minTenorMidi = tnm;
      }
      if (isFinite(minTenorMidi) && minTenorMidi < 55) {
        octaveShift = 1;
      }
    } else if (instKey === 'saxofone' && v === 's') {
      var maxSaxMidi = -Infinity;
      var allSaxNotes = targetPart.querySelectorAll('note');
      for (var sxIdx = 0; sxIdx < allSaxNotes.length; sxIdx++) {
        var sxm = noteElementMidi(allSaxNotes[sxIdx]);
        if (sxm != null && sxm > maxSaxMidi) maxSaxMidi = sxm;
      }
      if (isFinite(maxSaxMidi) && maxSaxMidi > 84) {
        octaveShift = -1;
      }
    }

    if (octaveShift !== 0) {
      var shiftPitches = targetPart.querySelectorAll('note > pitch');
      for (var spIdx = 0; spIdx < shiftPitches.length; spIdx++) {
        transposePitchNode(shiftPitches[spIdx], octaveShift * 7, octaveShift * 12);
      }
    }

    cleanMuseScoreLayout(doc, targetPart);

    /* Aplica recursos de cordas (cores por corda, dedilhado e arcadas automaticas) */
    if (profile.isString && STRING_INSTRUMENTS[instKey]) {
      var applyStringVisuals = (
        (instKey === 'violin' && (v === 's' || v === 'c')) ||
        (instKey === 'viola' && (v === 'c' || v === 't' || v === 's')) ||
        (instKey === 'violoncelo' && (v === 't' || v === 'b'))
      );
      if (applyStringVisuals) {
        applyStringEnhancements(doc, targetPart, instKey);
      }
    }

    return new XMLSerializer().serializeToString(doc);
  }

  window.PlayerHinarioAdapter = {
    normalizeInstrumentId: normalizeInstrumentId,
    parseAdapterHash: parseAdapterHash,
    extractAndAdaptVoice: extractAndAdaptVoice,
    STRING_INSTRUMENTS: STRING_INSTRUMENTS,
    INSTRUMENT_PROFILES: INSTRUMENT_PROFILES
  };
})();
