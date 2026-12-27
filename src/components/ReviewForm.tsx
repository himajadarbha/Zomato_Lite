'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getSource, rememberPosted, track } from '@/lib/browser';
import { BODY_MAX, NAME_MAX, STAR_WORDS, type FieldErrors, type Option, type SubmitResult } from '@/lib/shared';
import { Star } from './Star';

type Props = { slug: string; restaurantName: string; cuisines: Option[]; areas: Option[] };

const SEND_FAILED = 'That didn’t send. Your review is still here, so please try again.';

export function ReviewForm({ slug, restaurantName, cuisines, areas }: Props) {
  const router = useRouter();
  const [cuisineId, setCuisineId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [food, setFood] = useState(0);
  const [restaurant, setRestaurant] = useState(0);
  const [body, setBody] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState<'held' | 'already' | null>(null);
  // One key per form, so sending twice can never create two reviews.
  const submissionKey = useRef<string | null>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => track(slug, 'review_form_opened'), [slug]);
  useEffect(() => {
    if (alert) alertRef.current?.focus();
  }, [alert]);

  const missing = [!cuisineId && 'a cuisine', !areaId && 'an area', !food && 'a food rating', !restaurant && 'a restaurant rating']
    .filter((part): part is string => Boolean(part));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (missing.length || sending) return;
    setSending(true);
    setAlert('');
    setErrors({});
    submissionKey.current ??= crypto.randomUUID();

    try {
      const response = await fetch(`/api/restaurants/${slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cuisineId: Number(cuisineId),
          areaId: Number(areaId),
          foodRating: food,
          restaurantRating: restaurant,
          body,
          name,
          submissionKey: submissionKey.current,
          source: getSource(),
        }),
        signal: AbortSignal.timeout(20_000),
      });
      const data = await response.json();

      if (response.ok) {
        const result = data as SubmitResult;
        if (result.status === 'held') return finish('held');
        rememberPosted(result.review.id);
        router.push(`/restaurant/${slug}`);
        router.refresh();
        return; // Stay in the sending state until the page changes.
      }
      if (response.status === 409) return finish('already');
      if (response.status === 429) setAlert('Too many reviews right now. Please try again later.');
      else if (response.status === 400 && data.fields) {
        setErrors(data.fields);
        setAlert(data.fields.submissionKey ?? 'Please fix the highlighted answers and submit again.');
      } else setAlert(SEND_FAILED);
    } catch {
      setAlert(SEND_FAILED);
    }
    setSending(false);
  }

  function finish(state: 'held' | 'already') {
    setDone(state);
    window.scrollTo(0, 0);
  }

  if (done) {
    return (
      <div className="message" role="status">
        <h1>{done === 'held' ? 'Thanks. We’ll check your review before it goes live.' : 'You’ve already reviewed today.'}</h1>
        <p>
          {done === 'held'
            ? 'Reviews with links or certain words are checked by the restaurant first.'
            : 'Please come back after your next visit.'}
        </p>
        <Link className="button" href={`/restaurant/${slug}`}>
          Back to reviews
        </Link>
      </div>
    );
  }

  return (
    <>
      <Link className="back" href={`/restaurant/${slug}`}>
        Back to {restaurantName}
      </Link>
      <h1>Review {restaurantName}</h1>
      <form className="form" onSubmit={submit} noValidate>
        {alert && (
          <p className="alert" role="alert" tabIndex={-1} ref={alertRef}>
            {alert}
          </p>
        )}

        <div className="pair">
          <Dropdown id="cuisine" label="Cuisine you ate" options={cuisines} value={cuisineId} onChange={setCuisineId} error={errors.cuisineId} />
          <Dropdown id="area" label="Area you visited" options={areas} value={areaId} onChange={setAreaId} error={errors.areaId} />
        </div>

        <Rating name="Food" question="How was the food?" hint="Taste, freshness, portion" value={food} onChange={setFood} error={errors.foodRating} />
        <Rating name="Restaurant" question="How was the restaurant?" hint="Service, ambience, cleanliness" value={restaurant} onChange={setRestaurant} error={errors.restaurantRating} />

        <div className="field">
          <label htmlFor="body">Your review (optional)</label>
          <textarea
            id="body"
            value={body}
            maxLength={BODY_MAX}
            placeholder="What should other diners know?"
            onChange={(e) => setBody(e.target.value)}
            aria-describedby="body-count"
            aria-invalid={Boolean(errors.body)}
          />
          <span id="body-count" className="counter">
            {body.length}/{BODY_MAX}
          </span>
          {errors.body && <p className="error">{errors.body}</p>}
        </div>

        <div className="field">
          <label htmlFor="name">Your name (optional)</label>
          <input
            id="name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            aria-describedby="name-hint"
            aria-invalid={Boolean(errors.name)}
          />
          <span id="name-hint" className="hint">
            Shown publicly. Leave it empty to appear as Guest.
          </span>
          {errors.name && <p className="error">{errors.name}</p>}
        </div>

        <div className="submit-area">
          <button className="button" disabled={missing.length > 0 || sending} aria-describedby="missing">
            {sending ? 'Submitting…' : 'Submit review'}
          </button>
          <p id="missing" className="hint">
            {missing.length > 0 && `Still needed: ${missing.join(', ')}.`}
          </p>
        </div>
      </form>
    </>
  );
}

function Dropdown(props: {
  id: string;
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      <select
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.error ? `${props.id}-error` : undefined}
      >
        <option value="" disabled>
          Select
        </option>
        {props.options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {props.error && (
        <p id={`${props.id}-error`} className="error">
          {props.error}
        </p>
      )}
    </div>
  );
}

function Rating(props: {
  name: string;
  question: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
}) {
  return (
    <fieldset className="rating">
      <legend>{props.question}</legend>
      <p className="hint">{props.hint}</p>
      <div className="rating-row">
        <div className="rating-stars">
          {STAR_WORDS.map((word, i) => (
            <label key={word} className={i < props.value ? 'on' : undefined}>
              <input
                type="radio"
                name={props.name}
                value={i + 1}
                checked={props.value === i + 1}
                onChange={() => props.onChange(i + 1)}
                aria-label={`${props.name}, ${i + 1} of 5, ${word}`}
              />
              <Star filled={i < props.value} size={34} />
            </label>
          ))}
        </div>
        <span className="rating-word" aria-hidden="true">
          {props.value ? STAR_WORDS[props.value - 1] : ''}
        </span>
      </div>
      {props.error && <p className="error">{props.error}</p>}
    </fieldset>
  );
}
