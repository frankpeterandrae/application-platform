/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { type Mocked, createMock } from '@application-platform/shared-testing';
import { vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
	let fixture: ComponentFixture<HomeComponent>;
	let mockMeta: Mocked<Meta>;
	let mockTitle: Mocked<Title>;

	beforeEach(async () => {
		mockMeta = createMock<Meta>({
			updateTag: vi.fn()
		});

		mockTitle = createMock<Title>({
			setTitle: vi.fn()
		});

		await setupTestingModule({
			imports: [HomeComponent],
			providers: [
				{ provide: Meta, useValue: mockMeta },
				{ provide: Title, useValue: mockTitle }
			]
		});

		fixture = TestBed.createComponent(HomeComponent);
		fixture.detectChanges();
	});

	it('should set the page metadata', () => {
		expect(mockTitle.setTitle).toHaveBeenCalledWith('Frank-Peter Andrä - Home of frankpeterandrae.de');

		expect(mockMeta.updateTag).toHaveBeenCalledWith({
			name: 'description',
			content:
				'Discover the website of Frank-Peter Andrä with topics such as Warhammer, photography and ice hockey. Contact: admin@frankpeterandrae.de'
		});
	});
});
