'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  X,
  Trash2,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Check,
  GripVertical,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PokeApiService, PokemonSearchResult } from '@/infrastructure/pokemon/pokeapi-service';
import { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { TypeSynergyCalculator, TeamSynergyReport } from '@/domain/services/type-synergy-calculator';
import { TypeBall } from '@/components/ui/type-ball';
import { cn } from '@/lib/utils';

const EMPTY_TEAM: PokemonTeamMember[] = [];
const TEAM_SUGGESTIONS = [
  { id: 1, name: 'Bulbasaur' },
  { id: 4, name: 'Charmander' },
  { id: 7, name: 'Squirtle' },
  { id: 25, name: 'Pikachu' },
  { id: 133, name: 'Eevee' },
  { id: 143, name: 'Snorlax' },
];

function capitalizeFirstLetter(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

interface TeamBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  levelCap: number;
  initialTeam?: PokemonTeamMember[];
  onSaveTeam?: (team: PokemonTeamMember[]) => void;
  trainerName?: string;
}

interface TeamBuilderSpriteProps {
  species: string;
  shiny?: boolean;
  width: number;
  height: number;
  className?: string;
}

function TeamBuilderSprite({
  species,
  shiny = false,
  width,
  height,
  className,
}: TeamBuilderSpriteProps) {
  const [useStaticFallback, setUseStaticFallback] = useState(false);
  const animatedSprite = PokeApiService.getGen5AnimatedFrontGif(species, shiny);
  const staticSprite = PokeApiService.getPixelSprite(species, { shiny });

  return (
    <Image
      src={useStaticFallback ? staticSprite : animatedSprite}
      alt={species}
      width={width}
      height={height}
      className={className}
      style={{ imageRendering: 'pixelated' }}
      unoptimized
      onError={() => {
        if (!useStaticFallback) setUseStaticFallback(true);
      }}
    />
  );
}

export function TeamBuilderModal({
  isOpen,
  onClose,
  levelCap,
  initialTeam = EMPTY_TEAM,
  onSaveTeam,
  trainerName = 'Treinador',
}: TeamBuilderModalProps) {
  const [team, setTeam] = useState<PokemonTeamMember[]>(initialTeam);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'editor' | 'synergy'>('editor');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);
  const [searchResults, setSearchResults] = useState<PokemonSearchResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const nextTeam = initialTeam.slice(0, 6);
    setTeam(nextTeam);
    setSelectedSlotIdx(Math.max(0, nextTeam.length - 1));
    setSearchError(null);
    setSearchQuery('');
    setSearchResults([]);
    setActiveTab('editor');
  }, [initialTeam, isOpen]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!isOpen || query.length < 2) {
      setSearchResults([]);
      setLoadingResults(false);
      return;
    }

    let isCurrentSearch = true;
    const timeoutId = window.setTimeout(() => {
      setLoadingResults(true);
      PokeApiService.searchPokemon(query, 12)
        .then((results) => {
          if (isCurrentSearch) setSearchResults(results);
        })
        .catch((error: unknown) => {
          console.error('Falha ao pesquisar Pokémon:', error);
          if (isCurrentSearch) {
            setSearchResults([]);
            setSearchError('Não foi possível carregar a busca agora. Tente novamente.');
          }
        })
        .finally(() => {
          if (isCurrentSearch) setLoadingResults(false);
        });
    }, 250);

    return () => {
      isCurrentSearch = false;
      window.clearTimeout(timeoutId);
    };
  }, [isOpen, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentMember = team[selectedSlotIdx] || null;
  const synergyReport: TeamSynergyReport = TypeSynergyCalculator.evaluateTeam(team);

  const handleSearchAndAdd = async (speciesName: string) => {
    const query = speciesName.trim();
    if (!query || team.length >= 6 || searching) return;

    setSearching(true);
    setSearchError(null);

    try {
      const pokemon = await PokeApiService.getPokemon(query.toLowerCase());
      if (!pokemon) {
        setSearchError(`Não encontrei "${query}". Tente outro nome.`);
        return;
      }
      const newMember: PokemonTeamMember = {
        species: pokemon.displayName,
        nickname: pokemon.displayName,
        level: levelCap,
        gender: 'M',
        isShiny: false,
        moves: pokemon.moves.slice(0, 4),
        item: '',
        ability: '',
        spriteUrl: pokemon.spriteUrl,
      };

      const updated = [...team, newMember];
      setTeam(updated);
      setSelectedSlotIdx(updated.length - 1);
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      console.error('Falha ao buscar Pokémon:', error);
      setSearchError('Não foi possível carregar a busca agora. Tente novamente.');
    } finally {
      setSearching(false);
    }
  };

  const updateCurrentMember = (fields: Partial<PokemonTeamMember>) => {
    if (!team[selectedSlotIdx]) return;
    setTeam((prev) =>
      prev.map((m, idx) => (idx === selectedSlotIdx ? { ...m, ...fields } : m))
    );
  };

  const handleRemoveMember = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = team.filter((_, i) => i !== idx);
    setTeam(updated);
    if (selectedSlotIdx >= updated.length) {
      setSelectedSlotIdx(Math.max(0, updated.length - 1));
    }
  };

  const handleDragStart = (idx: number) => {
    setDraggedIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetIdx: number) => {
    if (draggedIdx === null || draggedIdx === targetIdx) {
      setDraggedIdx(null);
      return;
    }
    const updated = [...team];
    const [moved] = updated.splice(draggedIdx, 1);
    updated.splice(targetIdx, 0, moved);
    setTeam(updated);
    setSelectedSlotIdx(targetIdx);
    setDraggedIdx(null);
  };

  const moveMember = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= team.length) return;
    const updated = [...team];
    [updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];
    setTeam(updated);
    setSelectedSlotIdx(nextIndex);
  };

  const handleSave = () => {
    if (onSaveTeam) {
      onSaveTeam(team);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-builder-title"
        className="team-builder-dialog relative flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--foreground)] shadow-2xl sm:p-6"
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-[var(--border)] pb-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
              {trainerName}
            </div>
            <h2 id="team-builder-title" className="mt-1 whitespace-nowrap text-xl font-black tracking-tight sm:text-3xl">
              Montar meu time
            </h2>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div className="flex border border-[var(--border)] bg-[var(--surface-soft)] p-1 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('editor')}
                className={cn(
                  "rounded-full px-3 py-2 transition-colors",
                  activeTab === 'editor'
                    ? "bg-[#292b35] text-white shadow-sm"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                )}
              >
                Equipe {team.length}/6
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('synergy')}
                className={cn(
                  "rounded-full px-3 py-2 transition-colors",
                  activeTab === 'synergy'
                    ? "bg-[#292b35] text-white shadow-sm"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                )}
              >
                Tipos
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar montagem do time"
              className="border border-[var(--border)] p-2 text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="my-3 flex shrink-0 items-center gap-2 text-sm text-[var(--muted)]">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
          <span>Cap atual <strong className="text-[var(--foreground)]">{levelCap}</strong></span>
        </div>

        <div className="mb-4 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
            {Array.from({ length: 6 }).map((_, idx) => {
              const member = team[idx];
              const isSelected = selectedSlotIdx === idx && !!member;

              const types = member ? PokeApiService.getTypesForSpecies(member.species) : [];

              return (
                <div
                  key={idx}
                  draggable={!!member}
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={handleDragOver}
                  onDrop={() => handleDrop(idx)}
                  onClick={() => member && setSelectedSlotIdx(idx)}
                  className={cn(
                    "relative h-32 sm:h-36 rounded-2xl border p-2 flex flex-col justify-between transition-all select-none cursor-pointer",
                    isSelected
                      ? "bg-[#101c33] border-[var(--accent)] shadow-sm ring-2 ring-[#2bb8ff40]"
                      : member
                      ? "bg-[var(--surface-soft)] border-[var(--border)] hover:border-[var(--accent)]"
                      : "bg-[#070911] border-dashed border-[var(--border)] cursor-default"
                  )}
                >
                  {member ? (
                    <>
                      {/* Top Action Bar */}
                      <div className="flex items-center justify-between z-10">
                        <div className="flex items-center gap-1 text-xs text-[var(--muted)]">
                          <GripVertical className="h-3 w-3" />
                          <span>{idx + 1}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              moveMember(idx, -1);
                            }}
                            disabled={idx === 0}
                            aria-label={`Mover ${member.species} para a esquerda`}
                            className="rounded-full p-1 text-[var(--muted)] hover:bg-[#292b35] disabled:opacity-30"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              moveMember(idx, 1);
                            }}
                            disabled={idx === team.length - 1}
                            aria-label={`Mover ${member.species} para a direita`}
                            className="rounded-full p-1 text-[var(--muted)] hover:bg-[#292b35] disabled:opacity-30"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          {member.isShiny && (
                            <span className="text-yellow-400 text-xs" title="Shiny">★</span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleRemoveMember(idx, e)}
                            className="rounded-full p-1 text-[var(--muted)] hover:bg-[#3b171d] hover:text-[#ff8793] transition-colors"
                            title="Remover"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>

                      {/* Pixel-art animated sprite when available */}
                      <div className="relative w-full h-16 flex items-center justify-center">
                        <TeamBuilderSprite
                          key={`${idx}-${member.species}-${Boolean(member.isShiny)}`}
                          species={member.species}
                          shiny={member.isShiny}
                          width={64}
                          height={64}
                          className="object-contain filter drop-shadow"
                        />
                      </div>

                      {/* Member Info */}
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-[var(--foreground)] truncate">
                          <span className="truncate">
                            {capitalizeFirstLetter(member.nickname || member.species)}
                          </span>
                          {member.gender && member.gender !== 'N' && (
                            <span className={cn(
                              "text-[10px] ml-1",
                              member.gender === 'M' ? "text-blue-500" : "text-pink-500"
                            )}>
                              {member.gender === 'M' ? '♂' : '♀'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 mt-1">
                          {types.map((t) => (
                            <TypeBall key={t} type={t} size="md" />
                          ))}
                          <span className="text-[10px] text-[var(--muted)] ml-auto">
                            L{member.level}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-[var(--muted)] text-xs">
                      <span className="font-bold">{idx + 1}</span>
                      <span>Vazio</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {activeTab === 'editor' && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            {team.length < 6 && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (searchResults[0]) void handleSearchAndAdd(searchResults[0].name);
                }}
                className="space-y-3 border border-[var(--border)] bg-[var(--surface-soft)] p-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="Buscar Pokémon pelo nome"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchError(null);
                      setSearchQuery(e.target.value);
                    }}
                    aria-label="Buscar Pokémon"
                    className="min-w-0 flex-1 border border-[var(--border)] bg-[#0d0e13] px-4 py-3 text-sm text-[var(--foreground)] placeholder-[#777b88] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[#f42f5540]"
                  />
                  <button
                    type="submit"
                    disabled={searching || loadingResults || searchResults.length === 0 || team.length >= 6}
                    className="bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#fa4762] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {searching ? 'Adicionando…' : 'Adicionar primeiro'}
                  </button>
                </div>
                {searchQuery.trim().length >= 2 ? (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[var(--muted)]">
                      {loadingResults ? 'Buscando Pokémon…' : 'Resultados'}
                    </span>
                    <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
                      {searchResults.map((pokemon) => (
                        <button
                          key={pokemon.id}
                          type="button"
                          disabled={team.length >= 6 || searching}
                          onClick={() => void handleSearchAndAdd(pokemon.name)}
                          className="flex w-28 shrink-0 flex-col items-center border border-[var(--border)] bg-[#12141a] p-2 text-center transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-sm disabled:opacity-50"
                        >
                          <Image
                            src={PokeApiService.getPixelSprite(pokemon.name)}
                            alt=""
                            width={48}
                            height={48}
                            className="h-12 w-12 object-contain [image-rendering:pixelated]"
                            unoptimized
                          />
                          <span className="w-full truncate text-xs font-bold capitalize text-[var(--foreground)]">
                            {pokemon.name.replace(/-/g, ' ')}
                          </span>
                          <div className="flex h-5 items-center gap-1">
                            {PokeApiService.getTypesForSpecies(pokemon.name).map((type) => (
                              <TypeBall key={type} type={type} size="sm" />
                            ))}
                          </div>
                        </button>
                      ))}
                      {!loadingResults && searchResults.length === 0 && (
                        <p className="py-2 text-sm text-[var(--muted)]">Nenhum Pokémon encontrado.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[var(--muted)]">Sugestões</span>
                    <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
                      {TEAM_SUGGESTIONS.map((pokemon) => (
                        <button
                          key={pokemon.id}
                          type="button"
                          disabled={team.length >= 6 || searching}
                          onClick={() => void handleSearchAndAdd(pokemon.name)}
                          className="flex w-24 shrink-0 flex-col items-center border border-[var(--border)] bg-[#12141a] p-2 text-center transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-sm disabled:opacity-50"
                        >
                          <Image
                            src={PokeApiService.getPixelSprite(pokemon.name)}
                            alt=""
                            width={44}
                            height={44}
                            className="h-11 w-11 object-contain [image-rendering:pixelated]"
                            unoptimized
                          />
                          <span className="w-full truncate text-xs font-bold capitalize text-[var(--foreground)]">
                            {pokemon.name}
                          </span>
                          <div className="flex h-5 items-center gap-1">
                            {PokeApiService.getTypesForSpecies(pokemon.name).map((type) => (
                              <TypeBall key={type} type={type} size="sm" />
                            ))}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            )}

            {searchError && (
              <p role="alert" className="border border-[#8b2936] bg-[#2b1218] px-4 py-3 text-sm text-[#ff9dab]">{searchError}</p>
            )}

            {currentMember ? (
              <div className="space-y-5 border border-[var(--border)] bg-[var(--surface-soft)] p-4 sm:p-5">
                <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden border border-[var(--border)] bg-[#0d0e13]">
                      <TeamBuilderSprite
                        key={`${currentMember.species}-${Boolean(currentMember.isShiny)}`}
                        species={currentMember.species}
                        shiny={currentMember.isShiny}
                        width={80}
                        height={80}
                        className="object-contain"
                      />
                      {currentMember.isShiny && (
                        <span className="absolute top-1 right-1 text-yellow-400 text-xs">★</span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black tracking-tight text-[var(--foreground)]">
                          {capitalizeFirstLetter(currentMember.species)}
                        </h3>
                        <span className="text-xs text-[var(--muted)]">
                          #{PokeApiService.resolvePokemonId(currentMember.species) ?? '—'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-2">
                        {PokeApiService.getTypesForSpecies(currentMember.species).map((t) => (
                          <TypeBall key={t} type={t} size="md" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCurrentMember({ isShiny: !currentMember.isShiny })}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition-colors",
                        currentMember.isShiny
                          ? "bg-[#332719] border-[#a98031] text-[#f3c75e] font-bold"
                          : "bg-[#0d0e13] border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
                      )}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                      <span>{currentMember.isShiny ? 'Shiny Ativado ★' : 'Tornar Shiny'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium text-[var(--muted)]">
                      Apelido
                    </label>
                    <input
                      type="text"
                      value={capitalizeFirstLetter(currentMember.nickname || '')}
                      onChange={(e) =>
                        updateCurrentMember({ nickname: capitalizeFirstLetter(e.target.value) })
                      }
                      placeholder={capitalizeFirstLetter(currentMember.species)}
                      className="w-full border border-[var(--border)] bg-[#0d0e13] px-3 py-2.5 text-[var(--foreground)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[#f42f5540]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-[var(--muted)]">
                      Nível
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={levelCap}
                      value={currentMember.level}
                      onChange={(e) =>
                        updateCurrentMember({
                          level: Math.min(Math.max(1, Number(e.target.value)), levelCap),
                        })
                      }
                      className="w-full border border-[var(--border)] bg-[#0d0e13] px-3 py-2.5 text-[var(--foreground)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[#f42f5540]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-[var(--muted)]">
                      Gênero
                    </label>
                    <div className="flex border border-[var(--border)] bg-[#0d0e13] p-1">
                      <button
                        type="button"
                        onClick={() => updateCurrentMember({ gender: 'M' })}
                        className={cn(
                          "flex-1 rounded-lg py-2 text-center font-semibold",
                          currentMember.gender === 'M' ? "bg-[#202737] text-blue-300 shadow-sm" : "text-[var(--muted)]"
                        )}
                      >
                        ♂ Macho
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCurrentMember({ gender: 'F' })}
                        className={cn(
                          "flex-1 rounded-lg py-2 text-center font-semibold",
                          currentMember.gender === 'F' ? "bg-[#35202c] text-pink-300 shadow-sm" : "text-[var(--muted)]"
                        )}
                      >
                        ♀ Fêmea
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCurrentMember({ gender: 'N' })}
                        className={cn(
                          "flex-1 rounded-lg py-2 text-center font-semibold",
                          currentMember.gender === 'N' ? "bg-[#292b35] text-[var(--foreground)] shadow-sm" : "text-[var(--muted)]"
                        )}
                      >
                        ⚲ Neutro
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-[var(--muted)]">
                      Item
                    </label>
                    <input
                      type="text"
                      value={currentMember.item || ''}
                      onChange={(e) => updateCurrentMember({ item: e.target.value })}
                      placeholder="Opcional"
                      className="w-full border border-[var(--border)] bg-[#0d0e13] px-3 py-2.5 text-[var(--foreground)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[#f42f5540]"
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--border)] pt-4">
                  <label className="block text-sm font-semibold text-[var(--foreground)]">
                    Golpes
                  </label>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[0, 1, 2, 3].map((moveSlot) => (
                      <input
                        key={moveSlot}
                        type="text"
                        value={capitalizeFirstLetter(currentMember.moves[moveSlot] || '')}
                        onChange={(e) => {
                          const updatedMoves = [...currentMember.moves];
                          updatedMoves[moveSlot] = capitalizeFirstLetter(e.target.value);
                          updateCurrentMember({ moves: updatedMoves });
                        }}
                        placeholder={`Move ${moveSlot + 1}`}
                        className="border border-[var(--border)] bg-[#0d0e13] px-3 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[#f42f5540]"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-[var(--border)] bg-[var(--surface-soft)] p-8 text-center text-sm text-[var(--muted)]">
                Adicione um Pokémon para editar os detalhes.
              </div>
            )}
          </div>
        )}

        {activeTab === 'synergy' && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            <div className="flex flex-col gap-4 border border-[var(--border)] bg-[var(--surface-soft)] p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="block text-sm font-bold text-[var(--foreground)]">
                  Cobertura de tipos
                </span>
                <div className="mt-1 text-sm text-[var(--muted)]">
                  {team.length === 0 ? 'Adicione Pokémon para ver a cobertura.' : `${team.length} Pokémon na equipe`}
                </div>
              </div>

              <div className="flex-1 space-y-2 md:max-w-lg">
                {synergyReport.criticalWeaknesses.length > 0 ? (
                  synergyReport.criticalWeaknesses.map((warn, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 border border-[#765d2b] bg-[#292114] p-3 text-sm text-[#f3c75e]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{warn}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 border border-[#275a4d] bg-[#10231f] p-3 text-sm text-[#90e0bd]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>Nenhuma fraqueza crítica encontrada.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <span className="block text-sm font-semibold text-[var(--muted)]">
                Defesas por tipo
              </span>

              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2">
                {synergyReport.defenseSummaries.map((summary) => (
                  <div
                    key={summary.type}
                    className={cn(
                      "flex flex-col items-center justify-between rounded-xl border p-2 text-center text-xs",
                      summary.isCritical
                        ? "bg-[#30151c] border-[#8b2936] text-[#ff9dab]"
                        : summary.immuneCount > 0
                        ? "bg-[#10231f] border-[#275a4d] text-[#90e0bd]"
                        : "bg-[#14161d] border-[var(--border)] text-[var(--foreground)]"
                    )}
                  >
                    <div className="flex items-center justify-center mb-1">
                      <TypeBall type={summary.type} size="md" />
                    </div>

                    <span className="mb-1 truncate text-[10px] font-bold capitalize">
                      {summary.type}
                    </span>

                    <div className="w-full space-y-0.5 text-[10px]">
                      {summary.weakCount > 0 && (
                      <span className="block font-semibold">
                        Fraco {summary.weakCount}
                        </span>
                      )}
                      {summary.resistCount > 0 && (
                      <span className="block text-[var(--muted)]">
                        Resist. {summary.resistCount}
                        </span>
                      )}
                      {summary.immuneCount > 0 && (
                      <span className="block font-semibold">
                        Imune {summary.immuneCount}
                        </span>
                      )}
                      {summary.weakCount === 0 && summary.resistCount === 0 && summary.immuneCount === 0 && (
                      <span className="block text-[var(--muted)]">Neutro</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex shrink-0 items-center justify-between border-t border-[var(--border)] pt-4">
          <span className="text-sm text-[var(--muted)]">
            {team.length} de 6
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#2bb8ff] px-5 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#04101f] transition hover:brightness-110"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
