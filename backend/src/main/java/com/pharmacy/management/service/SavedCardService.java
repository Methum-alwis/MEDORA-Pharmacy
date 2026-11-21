package com.pharmacy.management.service;

import com.pharmacy.management.dto.AddCardRequest;
import com.pharmacy.management.dto.SavedCardResponse;
import com.pharmacy.management.entity.SavedCard;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.SavedCardRepository;
import com.pharmacy.management.util.CardValidationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SavedCardService {

    private final SavedCardRepository savedCardRepository;

    @Transactional(readOnly = true)
    public List<SavedCardResponse> getSavedCards(User customer) {
        return savedCardRepository.findByCustomerAndActiveTrueOrderByIsDefaultDescCreatedAtDesc(customer)
                .stream()
                .map(SavedCardResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SavedCard getSavedCardEntity(Long id, User customer) {
        return savedCardRepository.findByIdAndCustomerAndActiveTrue(id, customer)
                .orElseThrow(() -> new ResourceNotFoundException("Saved card not found."));
    }

    @Transactional
    public SavedCardResponse addCard(User customer, AddCardRequest request) {
        CardValidationUtil.validateCardDetails(
                request.cardholderName(),
                request.cardNumber(),
                request.expiryMonth(),
                request.expiryYear(),
                request.cvv()
        );

        String cleanNum = CardValidationUtil.cleanCardNumber(request.cardNumber());
        SavedCard.Brand brand = CardValidationUtil.detectBrand(cleanNum);
        String last4 = cleanNum.substring(cleanNum.length() - 4);
        String token = "TOKEN-" + UUID.randomUUID().toString().substring(0, 18).toUpperCase();

        boolean existingCards = savedCardRepository.findByCustomerAndActiveTrueOrderByIsDefaultDescCreatedAtDesc(customer).isEmpty();
        boolean setAsDefault = request.setAsDefault() || existingCards;

        if (setAsDefault) {
            savedCardRepository.clearDefaultStatusForCustomer(customer);
        }

        SavedCard card = SavedCard.builder()
                .customer(customer)
                .cardholderName(request.cardholderName().trim().toUpperCase())
                .cardBrand(brand)
                .last4(last4)
                .expiryMonth(request.expiryMonth().trim())
                .expiryYear(request.expiryYear().trim().length() == 2 ? "20" + request.expiryYear().trim() : request.expiryYear().trim())
                .providerToken(token)
                .isDefault(setAsDefault)
                .active(true)
                .build();

        SavedCard saved = savedCardRepository.save(card);
        return SavedCardResponse.from(saved);
    }

    @Transactional
    public void setDefaultCard(Long cardId, User customer) {
        SavedCard target = getSavedCardEntity(cardId, customer);
        savedCardRepository.clearDefaultStatusForCustomer(customer);
        target.setDefault(true);
        savedCardRepository.save(target);
    }

    @Transactional
    public void removeCard(Long cardId, User customer) {
        SavedCard target = getSavedCardEntity(cardId, customer);
        target.setActive(false);
        target.setDefault(false);
        savedCardRepository.save(target);
    }
}
