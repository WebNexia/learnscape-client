import { Box, Checkbox, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Rating } from '@mui/material';
import CustomTextField from '../forms/customFields/CustomTextField';
import { TestParticipantField } from '../../interfaces/test';

export type ParticipantFieldValues = Record<string, string | number | string[]>;

export const participantFieldsReady = (fields: TestParticipantField[], values: ParticipantFieldValues) =>
	fields.every((field) => {
		if (!field.required) return true;
		const value = values[field.fieldId || field.identity || ''];
		if (field.type === 'checkbox') return Array.isArray(value) && value.length > 0;
		if (field.type === 'rating') return typeof value === 'number' && value > 0;
		if (field.identity === 'name') return typeof value === 'string' && value.trim().length >= 2;
		if (field.type === 'email') return typeof value === 'string' && value.includes('@');
		if (typeof value === 'string') return value.trim().length > 0;
		return value !== undefined;
	});

const fieldLabelSx = {
	mb: 0.5,
	display: 'block',
	color: '#01435A',
	fontWeight: 600,
	fontSize: '0.85rem',
};

const fieldPlaceholder = (field: TestParticipantField) => field.placeholder?.trim() || field.label;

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
		{fields.map((field, index) => {
			const fieldKey = field.fieldId || field.identity || `field-${index}`;
			const value = values[fieldKey];
			if (field.type === 'textarea') {
				return (
					<Box key={fieldKey}>
						<FormLabel required={field.required} sx={fieldLabelSx}>
							{field.label}
						</FormLabel>
						<CustomTextField
							required={field.required}
							placeholder={fieldPlaceholder(field)}
							value={typeof value === 'string' ? value : ''}
							onChange={(event) => onChange(fieldKey, event.target.value)}
							multiline
							rows={3}
							fullWidth
							sx={{ marginBottom: 0 }}
						/>
					</Box>
				);
			}
			if (field.type === 'rating') {
				return (
					<Box key={fieldKey}>
						<FormLabel required={field.required} sx={fieldLabelSx}>
							{field.label}
						</FormLabel>
						<Rating
							value={typeof value === 'number' ? value : 0}
							max={field.maxRating || 5}
							onChange={(_event, next) => onChange(fieldKey, next || 0)}
						/>
					</Box>
				);
			}
			if (field.type === 'multiple-choice') {
				return (
					<FormControl key={fieldKey} required={field.required}>
						<FormLabel sx={fieldLabelSx}>{field.label}</FormLabel>
						<RadioGroup value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(fieldKey, event.target.value)}>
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
					<FormControl key={fieldKey} required={field.required}>
						<FormLabel sx={fieldLabelSx}>{field.label}</FormLabel>
						{(field.options || []).map((option) => (
							<FormControlLabel
								key={option}
								control={
									<Checkbox
										size='small'
										checked={selected.includes(option)}
										onChange={(event) =>
											onChange(fieldKey, event.target.checked ? [...selected, option] : selected.filter((item) => item !== option))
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
					<Box key={fieldKey}>
						<FormLabel required={field.required} sx={fieldLabelSx}>
							{field.label}
						</FormLabel>
						<CustomTextField
							required={field.required}
							type='date'
							value={typeof value === 'string' ? value : ''}
							onChange={(event) => onChange(fieldKey, event.target.value)}
							fullWidth
							sx={{ marginBottom: 0 }}
						/>
					</Box>
				);
			}
			return (
				<Box key={fieldKey}>
					<FormLabel required={field.required} sx={fieldLabelSx}>
						{field.label}
					</FormLabel>
					<CustomTextField
						required={field.required}
						placeholder={fieldPlaceholder(field)}
						type={field.type === 'email' ? 'email' : 'text'}
						value={typeof value === 'string' ? value : ''}
						onChange={(event) => onChange(fieldKey, event.target.value)}
						fullWidth
						sx={{ marginBottom: 0 }}
					/>
				</Box>
			);
		})}
	</Box>
);

export default TestParticipantFields;
