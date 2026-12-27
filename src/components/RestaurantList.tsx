'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { getSource } from '@/lib/browser';
import { scoreWord, type RestaurantSummary } from '@/lib/shared';

type Props = { restaurants: RestaurantSummary[]; scenes: Record<string, ReactNode> };

const unique = (labels: string[]) => [...new Set(labels)].sort((a, b) => a.localeCompare(b));

export function RestaurantList({ restaurants, scenes }: Props) {
  const [cuisine, setCuisine] = useState('');
  const [area, setArea] = useState('');

  // Remembers the QR code's tag before the diner moves on to a restaurant.
  useEffect(() => void getSource(), []);

  const shown = restaurants.filter(
    (r) => (!cuisine || r.cuisines.includes(cuisine)) && (!area || r.areas.includes(area)),
  );

  return (
    <>
      <div className="pair filters">
        <Filter id="filter-cuisine" label="Cuisine" any="Any cuisine" value={cuisine} onChange={setCuisine} options={unique(restaurants.flatMap((r) => r.cuisines))} />
        <Filter id="filter-area" label="Area" any="Any area" value={area} onChange={setArea} options={unique(restaurants.flatMap((r) => r.areas))} />
      </div>
      <p className="visually-hidden" role="status">
        {shown.length === 1 ? '1 restaurant' : `${shown.length} restaurants`}
      </p>

      {shown.length > 0 ? (
        <ul className="places">
          {shown.map((r) => (
            <li key={r.slug} className="place">
              {scenes[r.slug]}
              <div className="place-text">
                <div className="place-top">
                  <h2>
                    <Link href={`/restaurant/${r.slug}`}>{r.name}</Link>
                  </h2>
                  {r.overallScore !== null && (
                    <span className="place-score">
                      {r.overallScore.toFixed(1)}
                      <span className="visually-hidden"> out of 5</span>
                    </span>
                  )}
                </div>
                <p className="place-meta">{r.cuisines.join(', ')}</p>
                <p className="place-meta">{r.areas.join(', ')}</p>
                {r.overallScore !== null && r.foodScore !== null && r.restaurantScore !== null ? (
                  <p className="place-ratings">
                    <span>
                      Food <strong>{r.foodScore.toFixed(1)}</strong>
                    </span>
                    <span>
                      Restaurant <strong>{r.restaurantScore.toFixed(1)}</strong>
                    </span>
                    <span>
                      {r.reviewCount === 1 ? '1 review' : `${r.reviewCount.toLocaleString('en-IN')} reviews`}
                      {scoreWord(r.overallScore, r.reviewCount) && `, ${scoreWord(r.overallScore, r.reviewCount)!.toLowerCase()}`}
                    </span>
                  </p>
                ) : (
                  <p className="place-none">No reviews yet. Be the first.</p>
                )}
                {r.latest && (
                  <figure className="place-latest">
                    <blockquote>{r.latest.body}</blockquote>
                    <figcaption>{r.latest.name}</figcaption>
                  </figure>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="places-none">
          <p>No restaurant here serves that cuisine in that area.</p>
          <button
            className="button plain"
            onClick={() => {
              setCuisine('');
              setArea('');
            }}
          >
            Show all restaurants
          </button>
        </div>
      )}
    </>
  );
}

function Filter(props: {
  id: string;
  label: string;
  any: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      <select id={props.id} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{props.any}</option>
        {props.options.map((label) => (
          <option key={label}>{label}</option>
        ))}
      </select>
    </div>
  );
}
