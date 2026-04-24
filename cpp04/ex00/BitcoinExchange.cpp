#include "BitcoinExchange.hpp"
#include <fstream>
#include <sstream>
#include <iostream>
#include <algorithm>

BitcoinExchange::BitcoinExchange() {}

BitcoinExchange::BitcoinExchange(const BitcoinExchange& other) {
    this->exchangeRates = other.exchangeRates;
}

BitcoinExchange& BitcoinExchange::operator=(const BitcoinExchange& other) {
    if (this != &other) {
        this->exchangeRates = other.exchangeRates;
    }
    return *this;
}

BitcoinExchange::~BitcoinExchange() {}

void BitcoinExchange::loadExchangeRates(const std::string& filename) {
    std::ifstream file(filename.c_str());
    if (!file.is_open()) {
        throw std::runtime_error("Error: could not open file.");
    }

    std::string line;
    std::getline(file, line);

    while (std::getline(file, line)) {
        std::string date;
        float rate;
        std::istringstream iss(line);
        if (std::getline(iss, date, ',') && iss >> rate) {
            exchangeRates[date] = rate;
        }
    }
}

float BitcoinExchange::getExchangeRate(const std::string& date) const {
    std::map<std::string, float>::const_iterator it = exchangeRates.lower_bound(date);
    if (it == exchangeRates.begin() && it->first != date) {
        throw std::runtime_error("Error: date not found in database.");
    }
    if (it != exchangeRates.begin() && (it == exchangeRates.end() || it->first != date)) {
        --it;
    }
    return it->second;
}

void BitcoinExchange::processInputFile(const std::string& filename) const {
    std::ifstream file(filename.c_str());
    if (!file.is_open()) {
        throw std::runtime_error("Error: could not open file.");
    }

    std::string line;
    std::getline(file, line);

    while (std::getline(file, line)) {
        std::istringstream iss(line);
        std::string date;
        float value;
        char sep;

        if (iss >> date >> sep >> value) {
            if (sep != '|') {
                std::cout << "Error: bad input => " << line << std::endl;
                continue;
            }

            if (value < 0 || value > 1000) {
                std::cout << "Error: not a positive number or too large a number." << std::endl;
                continue;
            }

            try {
                float rate = getExchangeRate(date);
                std::cout << date << " => " << value << " = " << value * rate << std::endl;
            } catch (const std::exception& e) {
                std::cout << e.what() << std::endl;
            }
        } else {
            std::cout << "Error: bad input => " << line << std::endl;
        }
    }
}