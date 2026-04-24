/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Fixed.cpp                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-26 03:13:28 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-26 03:13:28 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Fixed.hpp"

Fixed::Fixed() : _rawValue(0) {
    std::cout << "Default constructor called" << std::endl;
}

Fixed::Fixed(const int intValue) {
    std::cout << "Int constructor called" << std::endl;
    _rawValue = intValue << _fractionalBits;
}

Fixed::Fixed(const float floatValue) {
    std::cout << "Float constructor called" << std::endl;
    _rawValue = roundf(floatValue * (1 << _fractionalBits));
}

Fixed::Fixed(const Fixed &other) {
    std::cout << "Copy constructor called" << std::endl;
    *this = other;
}

Fixed &Fixed::operator=(const Fixed &other) {
    std::cout << "Copy assignment operator called" << std::endl;
    if (this != &other) {
        this->_rawValue = other.getRawBits();
    }
    return *this;
}

Fixed::~Fixed() {
    std::cout << "Destructor called" << std::endl;
}

int Fixed::getRawBits(void) const {
    std::cout << "getRawBits member function called" << std::endl;
    return this->_rawValue;
}

void Fixed::setRawBits(int const raw) {
    std::cout << "setRawBits member function called" << std::endl;
    this->_rawValue = raw;
}

float Fixed::toFloat(void) const {
    return static_cast<float>(_rawValue) / (1 << _fractionalBits);
}

int Fixed::toInt(void) const {
    return _rawValue >> _fractionalBits;
}

// Comparison operators
bool Fixed::operator>(const Fixed &other) const {
    return this->_rawValue > other._rawValue;
}

bool Fixed::operator<(const Fixed &other) const {
    return this->_rawValue < other._rawValue;
}

bool Fixed::operator>=(const Fixed &other) const {
    return this->_rawValue >= other._rawValue;
}

bool Fixed::operator<=(const Fixed &other) const {
    return this->_rawValue <= other._rawValue;
}

bool Fixed::operator==(const Fixed &other) const {
    return this->_rawValue == other._rawValue;
}

bool Fixed::operator!=(const Fixed &other) const {
    return this->_rawValue != other._rawValue;
}

// Arithmetic operators
Fixed Fixed::operator+(const Fixed &other) const {
    Fixed result;
    result.setRawBits(this->_rawValue + other._rawValue);
    return result;
}

Fixed Fixed::operator-(const Fixed &other) const {
    Fixed result;
    result.setRawBits(this->_rawValue - other._rawValue);
    return result;
}

Fixed Fixed::operator*(const Fixed &other) const {
    Fixed result(this->toFloat() * other.toFloat());
    return result;
}

Fixed Fixed::operator/(const Fixed &other) const {
    if (other._rawValue == 0) {
        throw std::runtime_error("Division by zero");
    }
    Fixed result(this->toFloat() / other.toFloat());
    return result;
}

// Increment/Decrement operators
Fixed &Fixed::operator++() {
    this->_rawValue++;
    return *this;
}

Fixed Fixed::operator++(int) {
    Fixed temp = *this;
    this->_rawValue++;
    return temp;
}

Fixed &Fixed::operator--() {
    this->_rawValue--;
    return *this;
}

Fixed Fixed::operator--(int) {
    Fixed temp = *this;
    this->_rawValue--;
    return temp;
}

// Static member functions
Fixed &Fixed::min(Fixed &a, Fixed &b) {
    return (a < b) ? a : b;
}

const Fixed &Fixed::min(const Fixed &a, const Fixed &b) {
    return (a < b) ? a : b;
}

Fixed &Fixed::max(Fixed &a, Fixed &b) {
    return (a > b) ? a : b;
}

const Fixed &Fixed::max(const Fixed &a, const Fixed &b) {
    return (a > b) ? a : b;
}

std::ostream &operator<<(std::ostream &out, const Fixed &fixed) {
    out << fixed.toFloat();
    return out;
}

