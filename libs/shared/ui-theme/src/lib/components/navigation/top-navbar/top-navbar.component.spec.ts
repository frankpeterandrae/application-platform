/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { afterEach, assert, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';
import { ResizeObserverMock } from '../../../../testing/resize-observer.mock';
import type { TopNavbarItem } from '../../../model';

import { TopNavbarComponent } from './top-navbar.component';

@Component({
	template: ''
})
class TestRouteComponent {}

describe('TopNavbarComponent', () => {
	let fixture: ComponentFixture<TopNavbarComponent>;
	let router: Router;
	let navigation: HTMLElement;
	let overlay: HTMLElement;
	let breakpointState: BehaviorSubject<BreakpointState>;

	const home = { id: 'home', label: 'Home', route: '/' };
	const services = { id: 'services', label: 'Services', route: '/services' };
	const contact = { id: 'contact', label: 'Contact', route: '/contact' };

	const settings: TopNavbarItem = {
		id: 'settings',
		label: 'Settings',
		route: '/settings',
		placement: 'overflow'
	};

	const preferredContact: TopNavbarItem = {
		...contact,
		placement: 'preferred'
	};

	const group: TopNavbarItem = {
		id: 'group',
		label: 'Group',
		children: [services, contact]
	};

	const nestedGroup: TopNavbarItem = {
		id: 'parent',
		label: 'Parent',
		children: [group]
	};

	const defaultItems = [home, services, contact];

	const render = async (items: readonly TopNavbarItem[] = defaultItems): Promise<void> => {
		fixture.componentRef.setInput('menuItems', items);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
	};

	const resize = (width: number): void => {
		ResizeObserverMock.resize(navigation, width);
		fixture.detectChanges();
	};

	const setMobile = (matches: boolean): void => {
		breakpointState.next({ matches, breakpoints: {} });
		fixture.detectChanges();
	};

	const navigate = async (url: string): Promise<void> => {
		await router.navigateByUrl(url);
		fixture.detectChanges();
	};

	const element = <T extends HTMLElement = HTMLElement>(selector: string, container = navigation): T => {
		const result = container.querySelector<T>(selector);

		assert(result, `Expected element matching "${selector}"`);

		return result;
	};

	const click = (target: HTMLElement): void => {
		target.click();
		fixture.detectChanges();
	};

	const escape = (target: HTMLElement): void => {
		target.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Escape',
				bubbles: true,
				cancelable: true
			})
		);

		fixture.detectChanges();
	};

	const trigger = () => element<HTMLButtonElement>('theme-menu button');

	const burger = () => element<HTMLButtonElement>('.navigation-overflow button');

	const links = () => navigation.querySelectorAll<HTMLAnchorElement>('a.navigation-link');

	const menuLink = () => element<HTMLAnchorElement>('a', overlay);

	const groups = () => overlay.querySelectorAll<HTMLButtonElement>('.navigation-group');

	const panel = () => overlay.querySelector('.fpa-menu-panel');

	const labels = (container: HTMLElement = navigation): string[] =>
		Array.from(container.querySelectorAll('a'), (link) => link.textContent?.trim() ?? '');

	const openOverflow = (): string[] => {
		click(burger());
		return labels(overlay);
	};

	const expectExpanded = (button: HTMLElement, expanded: boolean): void => {
		expect(button.getAttribute('aria-expanded')).toBe(String(expanded));
	};

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 80, 40));

		breakpointState = new BehaviorSubject<BreakpointState>({
			matches: false,
			breakpoints: {}
		});

		await setupTestingModule({
			imports: [TopNavbarComponent],
			providers: [
				provideRouter([{ path: '**', component: TestRouteComponent }]),
				provideLocationMocks(),
				{
					provide: BreakpointObserver,
					useValue: {
						observe: () => breakpointState.asObservable()
					}
				}
			]
		});

		fixture = TestBed.createComponent(TopNavbarComponent);
		router = TestBed.inject(Router);
		overlay = TestBed.inject(OverlayContainer).getContainerElement();

		await render([]);

		navigation = fixture.nativeElement.querySelector('[themeOverflow]');

		ResizeObserverMock.resize(element('.navigation-trigger-measurement'), 44);

		resize(1200);
	});

	afterEach(() => {
		breakpointState.complete();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	describe('rendering', () => {
		it('should render routed items and items with empty children as links', async () => {
			await render([home, { ...contact, children: [] }]);

			expect(labels()).toEqual(['Home', 'Contact']);
			expect(navigation.querySelector('button')).toBeNull();
		});

		it('should render navigation groups as collapsed buttons', async () => {
			await render([group]);

			expect(trigger().textContent).toContain('Group');
			expectExpanded(trigger(), false);
			expect(panel()).toBeNull();
		});

		it('should keep measurement elements hidden and non-interactive', async () => {
			await render();

			const measurements = element('.fpa-overflow-measurements');

			expect(measurements.getAttribute('aria-hidden')).toBe('true');
			expect(measurements.hasAttribute('inert')).toBe(true);
			expect(measurements.querySelectorAll('button, a, input, [tabindex]')).toHaveLength(0);
			expect(measurements.querySelectorAll('.navigation-measurement')).toHaveLength(3);
			expect(measurements.querySelectorAll('.navigation-trigger-measurement')).toHaveLength(1);
		});
	});

	describe('routing', () => {
		it.each(['/services', '/services?filter=red', '/services#details', '/services;view=list'])(
			'should identify the active link for %s',
			async (url) => {
				await navigate(url);
				await render();

				expect(links()[1].classList).toContain('link-active');
				expect(links()[1].getAttribute('aria-current')).toBe('page');
				expect(links()[0].hasAttribute('aria-current')).toBe(false);
			}
		);

		it('should update active links after navigation', async () => {
			await navigate('/');
			await render();

			const [first, second] = links();

			expect(first.getAttribute('aria-current')).toBe('page');
			expect(second.hasAttribute('aria-current')).toBe(false);

			await navigate('/services');

			expect(first.classList).not.toContain('link-active');
			expect(first.hasAttribute('aria-current')).toBe(false);
			expect(second.classList).toContain('link-active');
			expect(second.getAttribute('aria-current')).toBe('page');
		});

		it.each([
			{ url: '/dev/test', active: true },
			{ url: '/development', active: false }
		])('should resolve parent route activity for $url', async ({ url, active }) => {
			await navigate(url);
			await render([{ ...group, route: '/dev' }]);

			expect(element('theme-menu').classList.contains('link-active')).toBe(active);
			expect(trigger().hasAttribute('aria-current')).toBe(false);
		});

		it('should activate all ancestor groups without routes', async () => {
			await navigate('/services');
			await render([nestedGroup]);

			expect(element('theme-menu').classList).toContain('link-active');

			click(trigger());

			expect(groups()[0].classList).toContain('link-active');

			click(groups()[0]);

			expect(menuLink().getAttribute('aria-current')).toBe('page');
			expectExpanded(trigger(), true);
		});

		it('should highlight the overflow trigger for an active overflow item', async () => {
			await navigate('/settings');
			await render([home, settings]);

			const menu = element('.navigation-overflow');

			expect(menu.classList).toContain('link-active');

			await navigate('/');

			expect(menu.classList).not.toContain('link-active');
		});
	});

	describe('navigation groups', () => {
		it('should open and close a desktop menu', async () => {
			await render([group]);

			click(trigger());

			expectExpanded(trigger(), true);
			expect(panel()).not.toBeNull();
			expect(labels(overlay)).toEqual(['Services', 'Contact']);

			click(trigger());

			expectExpanded(trigger(), false);
			expect(panel()).toBeNull();
		});

		it('should close the menu when clicking outside', async () => {
			await render([group]);

			click(trigger());
			await fixture.whenStable();

			expectExpanded(trigger(), true);

			click(document.body);

			expectExpanded(trigger(), false);
			expect(panel()).toBeNull();
		});

		it('should toggle independent groups and reset them when closing the menu', async () => {
			await render([
				{
					...nestedGroup,
					children: [
						{ id: 'first', label: 'First', children: [services] },
						{ id: 'second', label: 'Second', children: [contact] }
					]
				}
			]);

			click(trigger());

			const [first, second] = groups();

			expect(groups()).toHaveLength(2);

			click(first);

			expectExpanded(first, true);
			expectExpanded(second, false);

			click(second);

			expectExpanded(first, true);
			expectExpanded(second, true);

			click(first);

			expectExpanded(first, false);
			expectExpanded(second, true);
			expectExpanded(trigger(), true);

			click(trigger());
			click(trigger());

			expectExpanded(groups()[0], false);
			expectExpanded(groups()[1], false);
		});
	});

	describe('overflow', () => {
		it('should distribute and restore items according to the available width', async () => {
			await render();

			expect(labels()).toEqual(['Home', 'Services', 'Contact']);
			expect(navigation.querySelector('.navigation-overflow')).toBeNull();

			resize(220);

			expect(labels()).toEqual(['Home', 'Services']);
			expectExpanded(burger(), false);

			resize(132);

			expect(labels()).toEqual(['Home']);

			resize(1200);

			expect(labels()).toEqual(['Home', 'Services', 'Contact']);
			expect(navigation.querySelector('.navigation-overflow')).toBeNull();
		});

		it('should keep permanently overflowed items inside the menu', async () => {
			await render([home, settings]);

			expect(labels()).toEqual(['Home']);
			expect(openOverflow()).toEqual(['Settings']);
		});

		it('should prioritize preferred items while preserving their original order', async () => {
			await render([home, services, preferredContact]);

			resize(220);

			expect(labels()).toEqual(['Home', 'Contact']);

			resize(132);

			expect(labels()).toEqual(['Contact']);
			expect(openOverflow()).toEqual(['Home', 'Services']);
		});

		it('should move all items into overflow when only the trigger fits', async () => {
			await render();

			resize(44);

			expect(labels()).toEqual([]);
			expect(openOverflow()).toEqual(['Home', 'Services', 'Contact']);
		});
	});

	describe('mobile', () => {
		it('should keep all items inside one menu regardless of placement or width', async () => {
			await render([home, services, preferredContact, settings]);

			setMobile(true);
			resize(1600);

			expect(labels()).toEqual([]);
			expect(navigation.querySelectorAll('.navigation-overflow')).toHaveLength(1);
			expect(openOverflow()).toEqual(['Home', 'Services', 'Contact', 'Settings']);
		});

		it('should restore configured placement when returning to desktop', async () => {
			await render([home, services, preferredContact, settings]);

			resize(132);

			expect(labels()).toEqual(['Contact']);

			setMobile(true);

			expect(labels()).toEqual([]);

			setMobile(false);

			expect(labels()).toEqual(['Contact']);

			resize(1200);

			expect(labels()).toEqual(['Home', 'Services', 'Contact']);
			expect(openOverflow()).toEqual(['Settings']);
		});

		it('should remove the mobile trigger when all items fit on desktop', async () => {
			await render();

			setMobile(true);

			expectExpanded(burger(), false);

			setMobile(false);

			expect(labels()).toEqual(['Home', 'Services', 'Contact']);
			expect(navigation.querySelector('.navigation-overflow')).toBeNull();
		});

		it('should not render a trigger for empty navigation', async () => {
			await render([]);

			setMobile(true);

			expect(labels()).toEqual([]);
			expect(navigation.querySelector('.navigation-overflow')).toBeNull();
		});
	});

	describe('focus management', () => {
		it.each(['resize', 'mobile'])('should transfer focus to the burger trigger after %s', async (change) => {
			await render();

			links()[2].focus();

			expect(document.activeElement).toBe(links()[2]);

			if (change === 'mobile') {
				setMobile(true);
			} else {
				resize(132);
			}

			await fixture.whenStable();

			expect(document.activeElement).toBe(burger());
			expectExpanded(burger(), false);
		});

		it.each([false, true])('should restore focus when the overflow trigger disappears with open=%s', async (open) => {
			await render();

			resize(132);

			if (open) {
				openOverflow();
				menuLink().focus();
			} else {
				burger().focus();
			}

			resize(1200);
			await fixture.whenStable();

			expect(document.activeElement).toBe(links()[0]);
			expect(navigation.querySelector('.navigation-overflow')).toBeNull();
			expect(panel()).toBeNull();
		});

		it('should preserve focus on an item that remains visible', async () => {
			await render();

			const first = links()[0];

			first.focus();

			resize(132);
			await fixture.whenStable();

			expect(document.activeElement).toBe(first);
		});

		it('should preserve focus outside the navigation', async () => {
			const outsideButton = document.createElement('button');

			document.body.appendChild(outsideButton);

			try {
				await render();

				links()[0].focus();
				outsideButton.focus();

				setMobile(true);
				await fixture.whenStable();

				expect(document.activeElement).toBe(outsideButton);
			} finally {
				outsideButton.remove();
			}
		});

		it('should not steal focus during an unrelated resize', async () => {
			await render();

			const previousFocus = document.activeElement;

			resize(132);
			await fixture.whenStable();

			expect(document.activeElement).toBe(previousFocus);
		});

		it('should close the overflow menu and restore trigger focus after redistribution', async () => {
			await render([...defaultItems, settings]);

			resize(132);
			openOverflow();

			menuLink().focus();

			expect(document.activeElement).toBe(menuLink());

			resize(220);
			await fixture.whenStable();

			expectExpanded(burger(), false);
			expect(document.activeElement).toBe(burger());
			expect(panel()).toBeNull();
		});

		it('should transfer overlay focus to the burger trigger when switching to mobile', async () => {
			await render([home, group]);

			click(trigger());
			menuLink().focus();

			setMobile(true);
			await fixture.whenStable();

			expect(document.activeElement).toBe(burger());
			expectExpanded(burger(), false);
			expect(panel()).toBeNull();
		});

		it('should preserve an open menu when the distribution remains unchanged', async () => {
			await render([home, settings]);

			openOverflow();

			resize(1000);
			await fixture.whenStable();

			expectExpanded(burger(), true);
			expect(panel()).not.toBeNull();
		});
	});

	describe('keyboard navigation', () => {
		it('should collapse a group without closing the surrounding menu', async () => {
			await render([{ ...group, placement: 'overflow' }]);

			openOverflow();

			click(groups()[0]);

			const button = groups()[0];

			menuLink().focus();
			escape(menuLink());

			expectExpanded(button, false);
			expectExpanded(burger(), true);
			expect(document.activeElement).toBe(button);
			expect(overlay.querySelector('a')).toBeNull();
		});

		it('should collapse nested groups one level at a time', async () => {
			await render([{ ...nestedGroup, placement: 'overflow' }]);

			openOverflow();

			click(groups()[0]);
			click(groups()[1]);

			const [parent, nested] = groups();

			menuLink().focus();
			escape(menuLink());

			expectExpanded(parent, true);
			expectExpanded(nested, false);
			expect(document.activeElement).toBe(nested);

			escape(nested);

			expectExpanded(parent, false);
			expect(document.activeElement).toBe(parent);
			expectExpanded(burger(), true);
		});
	});
});
