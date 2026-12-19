import { Box, Checkbox, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Rating } from '@mui/material';
import CustomTextField from '../forms/customFields/CustomTextField';
import { TestParticipantField } from '../../interfaces/test';

export type ParticipantFieldValues = Record<string, string | number | string[]>;

export const participantFieldsReady = (fields: TestParticipantField[], values: ParticipantFieldValues) =>
	fields.every((field) => {
		if (!field.required) return true;
		const value = values[field.fieldId];
		if (field.type === 'checkbox') return Array.isArray(value) && value.length > 0;
		if (field.type === 'rating') return typeof value === 'number' && value > 0;
		if (field.identity === 'name') return typeof value === 'string' && value.trim().length >= 2;
		if (field.type === 'email') return typeof value === 'string' && value.includes('@');
		if (typeof value === 'string') return value.trim().length > 0;
		return value !== undefined;
	});

const TestParticipantFields = ({
	fields,
	values,
	onChange,
}: {
	fields: TestParticipantField[];
	values: ParticipantFieldValues;
	onChange: (fieldId: string, value: string | number | string[]) => void;
}) => (
	<Box
		sx={{
			display: 'grid',
			gap: 2,
			width: '100%',
			textAlign: 'left',
			'& .MuiOutlinedInput-root': {
				borderRadius: '12px',
				backgroundColor: '#f8fbfc',
			},
		}}>
		{fields.map((field) => {
			const value = values[field.fieldId];
			if (field.type === 'textarea') {
				return (
					<CustomTextField
						key={field.fieldId}
						label={field.label}
						required={field.required}
						placeholder={field.placeholder}
						value={typeof value === 'string' ? value : ''}
						onChange={(event) => onChange(field.fieldId, event.target.value)}
						multiline
						rows={3}
						fullWidth
					/>
				);
			}
			if (field.type === 'rating') {
				return (
					<Box key={field.fieldId}>
						<FormLabel required={field.required} sx={{ fontSize: '0.85rem' }}>
							{field.label}
						</FormLabel>
						<Rating
							value={typeof value === 'number' ? value : 0}
							max={field.maxRating || 5}
							onChange={(_event, next) => onChange(field.fieldId, next || 0)}
						/>
					</Box>
				);
			}
			if (field.type === 'multiple-choice') {
				return (
					<FormControl key={field.fieldId} required={field.required}>
						<FormLabel sx={{ fontSize: '0.85rem' }}>{field.label}</FormLabel>
						<RadioGroup value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(field.fieldId, event.target.value)}>
							{(field.options || []).map((option) => (
								<FormControlLabel key={option} value={option} control={<Radio size='small' />} label={option} />
							))}
						</RadioGroup>
					</FormControl>
				);
			}
			if (field.type === 'checkbox') {
				const selected = Array.isArray(value) ? value : [];
				return (
					<FormControl key={field.fieldId} required={field.required}>
						<FormLabel sx={{ fontSize: '0.85rem' }}>{field.label}</FormLabel>
						{(field.options || []).map((option) => (
							<FormControlLabel
								key={option}
								control={
									<Checkbox
										size='small'
										checked={selected.includes(option)}
										onChange={(event) =>
											onChange(field.fieldId, event.target.checked ? [...selected, option] : selected.filter((item) => item !== option))
										}
									/>
								}
								label={option}
							/>
						))}
					</FormControl>
				);
			}
			if (field.type === 'date') {
				return (
					<CustomTextField
						key={field.fieldId}
						label={field.label}
						required={field.required}
						type='date'
						value={typeof value === 'string' ? value : ''}
						onChange={(event) => onChange(field.fieldId, event.target.value)}
						InputLabelProps={{ shrink: true }}
						fullWidth
					/>
				);
			}
			return (
				<CustomTextField
					key={field.fieldId}
					label={field.label}
					required={field.required}
					placeholder={field.placeholder}
					type={field.type === 'email' ? 'email' : 'text'}
					value={typeof value === 'string' ? value : ''}
					onChange={(event) => onChange(field.fieldId, event.target.value)}
					fullWidth
				/>
			);
		})}
	</Box>
);

export default TestParticipantFields;
